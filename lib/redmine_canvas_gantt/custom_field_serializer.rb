module RedmineCanvasGantt
  class CustomFieldSerializer
    def initialize(current_user:)
      @current_user = current_user
    end

    def serialize(custom_field)
      {
        id: custom_field.id,
        name: custom_field.name,
        field_format: custom_field.field_format,
        is_required: custom_field.is_required,
        regexp: custom_field.regexp,
        min_length: custom_field.min_length,
        max_length: custom_field.max_length,
        possible_values: custom_field.field_format.to_s == 'list' ? custom_field.possible_values : nil,
        text_formatting: custom_field.field_format.to_s == 'text' ? safe_text_formatting(custom_field) : nil
      }
    end

    def visible_for_project?(custom_field, project)
      @visibility ||= {}
      key = [custom_field.id, project&.id]
      @visibility.fetch(key) { @visibility[key] = custom_field.visible_by?(project, @current_user) }
    end

    def visible_reference_records(ids_by_class)
      ids_by_class.to_h do |klass, ids|
        scope = klass == CustomFieldEnumeration ? klass.all : klass.visible(@current_user)
        [klass, scope.where(id: ids.to_a).index_by { |record| record.id.to_s }]
      end
    end

    def editable_values(issue)
      issue.editable_custom_field_values(@current_user)
    end

    private

    def safe_text_formatting(custom_field)
      custom_field.text_formatting
    rescue StandardError
      nil
    end
  end
end
