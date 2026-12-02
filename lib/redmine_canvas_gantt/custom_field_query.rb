# frozen_string_literal: true

require 'set'

module RedmineCanvasGantt
  # Discovers fields independently of the current result set. Redmine owns
  # operator availability, value options, validation and SQL execution.
  class CustomFieldQuery
    FIELD = /\Acf_(\d+)\z/

    def initialize(project_ids:, current_user:)
      @projects = Project.where(id: project_ids)
                         .where(Project.allowed_to_condition(current_user, :view_issues))
                         .includes(:issue_custom_fields).to_a
      @current_user = current_user
      @projects_by_field = Hash.new { |hash, id| hash[id] = [] }
      @fields = {}
      global_fields = IssueCustomField.where(is_for_all: true).includes(:trackers, :roles).to_a
      scoped_fields = IssueCustomField.where(id: @projects.flat_map { |project| project.issue_custom_fields.map(&:id) })
                                     .includes(:trackers, :roles).index_by(&:id)
      trackers_by_project = Tracker.visible(@current_user).where(Project.table_name => { id: @projects.map(&:id) })
                                   .pluck(Project.arel_table[:id], Tracker.arel_table[:id]).group_by(&:first)
      @projects.each do |project|
        tracker_ids = trackers_by_project.fetch(project.id, []).map(&:last)
        (global_fields + project.issue_custom_fields.filter_map { |field| scoped_fields[field.id] }).each do |field|
          next unless field.trackers.any? { |tracker| tracker_ids.include?(tracker.id) }
          next unless field.visible_by?(project, @current_user)

          @fields["cf_#{field.id}"] = field
          @projects_by_field[field.id] << project
        end
      end
    end

    def filter_available?(key)
      @fields[key]&.is_filter?
    end

    def group_available?(key)
      @fields[key]&.group_statement.present?
    end

    def groupable_fields
      @fields.filter_map do |key, field|
        { field: key, name: field.name } if group_available?(key)
      end.sort_by { |option| option[:name] }
    end

    def column_fields
      @fields.values.sort_by { |field| [field.position || 0, field.name.downcase] }
    end

    def filters
      labels = IssueQuery.operators_labels
      column_fields.select(&:is_filter?).filter_map do |field|
        key = "cf_#{field.id}"
        definition = field.query_filter_options(value_query(field))
        operators = IssueQuery.operators_by_filter_type[definition[:type]]
        next if operators.blank?

        {
          field: key,
          name: field.name,
          type: definition[:type],
          format: field.field_format,
          operators: operators.map do |operator|
            { value: operator, label: labels[operator], requires_value: requires_value?(operator) }
          end,
          values: values_for(field, definition)
        }.compact
      end
    end

    private

    def value_query(field)
      projects = @projects_by_field[field.id]
      @value_queries ||= {}
      @value_queries[projects.map(&:id)] ||= IssueQuery.new.tap do |query|
        # IssueQuery#author_values uses all_projects when run without a root.
        # Bound that list to projects where the field is visible and enabled.
        query.define_singleton_method(:all_projects) { projects }
      end
    end

    def values_for(field, definition)
      return unless definition[:values]

      if field.format.target_class == Version
        choices = @projects_by_field[field.id].flat_map do |project|
          filter = field.query_filter_options(IssueQuery.new(project: project))
          options = filter[:values]
          Array(options.respond_to?(:call) ? options.call : options)
        end
        visible_ids = Version.visible(@current_user).where(id: choices.map { |value| value[1] }).ids.map(&:to_s).to_set
        choices.select { |value| visible_ids.include?(value[1].to_s) }.uniq { |value| value[1] }
      else
        values = definition[:values]
        values.respond_to?(:call) ? values.call : values
      end
    end

    def requires_value?(operator)
      # Ask the native validator once per operator whether blank is accepted.
      @required_values ||= {}
      @required_values.fetch(operator) do
        validator = IssueQuery.new
        validator.filters = { 'status_id' => { operator: operator, values: [''] } }
        validator.define_singleton_method(:available_filters) { {} }
        validator.validate_query_filters
        @required_values[operator] = validator.errors.any?
      end
    end
  end
end
