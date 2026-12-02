require_relative '../../spec_helper'

RSpec.describe RedmineCanvasGantt::CustomFieldQuery, type: :model do
  fixtures :projects, :users, :roles, :members, :member_roles, :enabled_modules,
           :trackers, :issue_statuses, :workflows, :enumerations, :issues

  let(:alice) { User.find(2) }
  let(:bob) { User.find(3) }
  let(:tracker) { Tracker.find(1) }
  let(:other_tracker) { Tracker.find(2) }
  let(:root) { project('canvas-custom-field-root') }
  let(:child) { project('canvas-custom-field-child', parent: root) }
  let(:role) { Role.create!(name: 'Canvas field test reader', permissions: [:view_issues]) }
  let(:owner) { field('Owner', 'user', multiple: true) }
  let(:team) { field('Team', 'list', possible_values: ['A, B', 'C|D'], multiple: true) }
  let(:target) { field('Target', 'version') }

  before do
    User.current = alice
    [root, child].each do |project|
      [alice, bob].each { |user| Member.create!(project: project, user: user, roles: [role]) }
    end
  end

  after { User.current = nil }

  def project(identifier, parent: nil)
    Project.create!(name: identifier, identifier: identifier, parent: parent,
                    is_public: false, enabled_module_names: ['issue_tracking'], trackers: [tracker])
  end

  def field(name, format, **attributes)
    IssueCustomField.create!({
      name: name, field_format: format, is_filter: true, visible: true, projects: [child], trackers: [tracker]
    }.merge(attributes))
  end

  def issue(subject, project: child, **attributes)
    Issue.create!({
      project: project, subject: subject, tracker: tracker, author: alice, status: tracker.default_status
    }.merge(attributes))
  end

  def custom_value(issue, field, *values)
    values.each { |value| CustomValue.create!(customized: issue, custom_field: field, value: value.to_s) }
  end

  def key(field)
    "cf_#{field.id}"
  end

  def resolve(user: alice, **params)
    User.current = user
    RedmineCanvasGantt::QueryStateResolver.new(
      project: root, params: ActionController::Parameters.new(params), current_user: user, issue_scope: Issue.visible(user),
      issue_includes: [:status, :project, { custom_values: :custom_field }]
    ).resolve(project_ids: [root.id, child.id], include_custom_field_options: true)
  end

  def visible_ids(result)
    result[:issues].map(&:id)
  end

  it 'discovers visible eligible formats in subprojects and uses native choices and operators' do
    [owner, team, target].each(&:id)
    %w[enumeration bool text int float date string].each { |format| field("Field #{format}", format) }
    field('Non-filter', 'list', is_filter: false, possible_values: ['A'])
    field('Wrong tracker', 'string', trackers: [other_tracker])
    field('Restricted name', 'string', visible: false, roles: [Role.find(1)])
    version = Version.create!(project: child, name: 'Child milestone')

    options = resolve.fetch(:custom_field_options)
    filters = options.fetch(:filters).index_by { |definition| definition[:name] }
    expect(filters.keys).to contain_exactly('Owner', 'Team', 'Target', *%w[enumeration bool text int float date string].map { |format| "Field #{format}" })
    expect(filters['Owner'][:values].map { |choice| choice[1].to_s }).to include('me', alice.id.to_s, bob.id.to_s)
    expect(filters['Team'][:values]).to include(['A, B', 'A, B'], ['C|D', 'C|D'])
    expect(filters['Target'][:values].map { |choice| choice[1] }).to include(version.id.to_s)
    expect(filters['Field date'][:operators]).to include(hash_including(value: '><', requires_value: true), hash_including(value: 't', requires_value: false))
    expect(options[:groupable].pluck(:field)).to include(key(owner), key(team), key(target))
    expect(resolve(show_subprojects: '0')[:custom_field_options][:filters]).to be_empty
  end

  it 'matches native saved-query IDs for each viewer and distinguishes contextual parents' do
    parent = issue('Parent')
    alice_issue = issue('Alice', parent_issue_id: parent.id)
    bob_issue = issue('Bob')
    both = issue('Both')
    no_team = issue('No team')
    custom_value(alice_issue, owner, alice.id)
    custom_value(bob_issue, owner, bob.id)
    custom_value(both, owner, alice.id, bob.id)
    custom_value(no_team, owner, alice.id)
    [alice_issue, bob_issue, both].each { |record| custom_value(record, team, 'A, B', 'C|D') }

    filters = {
      key(owner) => { operator: '=', values: ['me'] },
      key(team) => { operator: '=', values: ['A, B', 'C|D'] },
      'status_id' => { operator: '=', values: [alice_issue.status_id.to_s] }
    }
    query = IssueQuery.create!(name: 'Canvas fields', project: root, user: alice,
                               visibility: IssueQuery::VISIBILITY_PUBLIC,
                               filters: filters.merge('subproject_id' => { operator: '*', values: [''] }),
                               column_names: [:subject, key(owner).to_sym])
    [alice, bob].each do |user|
      result = resolve(user: user, query_id: query.id.to_s)
      expect(result[:warnings]).to be_empty
      expect(visible_ids(result)).to match_array(IssueQuery.find(query.id).base_scope.ids)
      expect(result[:initial_state][:custom_filters]).to eq(filters.except('status_id'))
      expect(result[:initial_state][:visible_columns]).to include("cf:#{owner.id}")
      expect(result[:context_issues].map(&:id)).to eq(user == alice ? [parent.id] : [])
    end

    explicit = { set_filter: '1', f: [key(owner)], op: { key(owner) => '=' },
                 v: { key(owner) => [alice.id.to_s, bob.id.to_s] }, tracker_ids: [tracker.id.to_s] }
    expect(visible_ids(resolve(**explicit))).to contain_exactly(alice_issue.id, bob_issue.id, both.id, no_team.id)
    expect(visible_ids(resolve(user: bob, **explicit))).to match_array(visible_ids(resolve(**explicit)))
    expect(visible_ids(resolve(query_id: query.id.to_s, canvas_without_cf: [key(owner)]))).to contain_exactly(alice_issue.id, bob_issue.id, both.id)
  end

  it 'executes format-specific and empty-value operators through native filters' do
    amount = field('Effort value', 'float')
    deadline = field('Deadline', 'date')
    large = issue('Large')
    small = issue('Small')
    empty = issue('Empty')
    custom_value(large, amount, '10.5')
    custom_value(small, amount, '3.2')
    custom_value(large, deadline, '2026-12-02')
    values = { key(amount) => ['10.1'], key(deadline) => ['2026-12-01', '2026-12-03'] }
    result = resolve(set_filter: '1', f: values.keys,
                     op: { key(amount) => '>=', key(deadline) => '><' }, v: values)
    expect(visible_ids(result)).to eq([large.id])
    result = resolve(set_filter: '1', f: [key(amount)], op: { key(amount) => '!*' })
    expect(visible_ids(result)).to include(empty.id)
    expect(visible_ids(result)).not_to include(large.id, small.id)
  end

  it 'returns no matches and a warning for disabled fields, deleted fields and unauthorized queries' do
    secret = field('Private owner', 'user', visible: false, roles: [Role.find(1)])
    selected = issue('Public issue')
    custom_value(selected, secret, alice.id)
    private_query = IssueQuery.create!(name: 'Private', project: root, user: alice, visibility: IssueQuery::VISIBILITY_PRIVATE)
    expect(visible_ids(resolve(user: bob, query_id: private_query.id.to_s))).to be_empty

    [secret, owner].each do |custom_field|
      custom_field.update!(is_filter: false) if custom_field == owner
      result = resolve(set_filter: '1', f: [key(custom_field)], op: { key(custom_field) => '!*' })
      expect(visible_ids(result)).to be_empty
      expect(result[:warnings]).not_to be_empty
      expect(result[:initial_state][:custom_filters]).to be_nil
    end

    deleted = key(team)
    team.destroy!
    result = resolve(set_filter: '1', f: [deleted], op: { deleted => '*' })
    expect(visible_ids(result)).to be_empty
    expect(result[:warnings]).not_to be_empty
  end
end
