require 'set'

module RedmineCanvasGantt
  class CustomFieldExtractor
    def initialize(serializer:, supported_formats:)
      @serializer = serializer
      @supported_formats = supported_formats
    end

    def build_column_metadata(fields)
      fields.map { |field| @serializer.serialize(field) }
    end

    # Extra formats and multiple values are read-only in the inline editor.
    # Resolve reference labels in batches and send only visible records.
    def build_display_values(issues)
      fields_by_issue = {}
      reference_ids = Hash.new { |hash, klass| hash[klass] = Set.new }
      issues.each do |issue|
        values, applicable_ids = issue_custom_field_data(issue)
        fields_by_issue[issue.id] = values.filter_map do |entry|
          field = entry.custom_field
          next unless field && applicable_ids.include?(field.id) && @serializer.visible_for_project?(field, issue.project)
          next if !field.multiple? && @supported_formats.include?(field.field_format)

          values = Array.wrap(entry.value).reject(&:blank?).map(&:to_s).uniq
          target = field.format.target_class
          if [User, Version, CustomFieldEnumeration].include?(target)
            reference_ids[target].merge(values)
          elsif target
            # Unknown reference formats need an explicit visibility contract.
            next
          end
          [field, values]
        end
      end

      records = @serializer.visible_reference_records(reference_ids)
      fields_by_issue.transform_values do |fields|
        fields.to_h do |field, values|
          references = records[field.format.target_class]
          display = values.filter_map do |value|
            if references
              record = references[value]
              next unless record
              next if record.is_a?(CustomFieldEnumeration) && record.custom_field_id != field.id
              [value, record.to_s]
            else
              [value, value]
            end
          end
          [field.id.to_s, display]
        end
      end
    end

    def extract_custom_fields(issue, editable)
      return [[], {}] unless editable

      issue_custom_field_values = @serializer.editable_values(issue)
      custom_fields = []
      custom_field_values = {}

      issue_custom_field_values.each do |custom_field_value|
        custom_field = custom_field_value.custom_field
        next unless custom_field
        next if custom_field.multiple?
        next unless @supported_formats.include?(custom_field.field_format.to_s)

        custom_fields << @serializer.serialize(custom_field)
        custom_field_values[custom_field.id.to_s] = custom_field_value.value
      end

      [custom_fields, custom_field_values]
    end

    def build_task_custom_field_values(issue)
      issue_custom_field_values, applicable_custom_field_ids = issue_custom_field_data(issue)
      issue_custom_field_values.each_with_object({}) do |custom_field_value, values|
        custom_field = custom_field_value.custom_field
        next unless custom_field
        next unless applicable_custom_field_ids.include?(custom_field.id)
        next if custom_field.multiple?
        next unless @supported_formats.include?(custom_field.field_format.to_s)
        next unless @serializer.visible_for_project?(custom_field, issue.project)

        values[custom_field.id.to_s] = custom_field_value.value
      end
    end

    private

    def issue_applicable_custom_field_ids(issue)
      available_fields = if issue.respond_to?(:available_custom_fields)
                           Array(issue.available_custom_fields)
                         else
                           []
                         end

      ids = available_fields
        .select { |field| field.respond_to?(:id) }
        .map(&:id)
        .compact

      ids.uniq
    rescue StandardError
      []
    end

    def issue_custom_field_data(issue)
      # Redmine's base implementation builds values from available fields. An
      # override must retain the independent applicability check and its order.
      if uses_base_custom_field_values?(issue)
        custom_field_values = issue.custom_field_values
        [custom_field_values, applicable_custom_field_ids_from_values(custom_field_values)]
      else
        applicable_custom_field_ids = issue_applicable_custom_field_ids(issue)
        [issue.custom_field_values, applicable_custom_field_ids]
      end
    end

    def applicable_custom_field_ids_from_values(custom_field_values)
      Array(custom_field_values)
        .filter_map { |value| value.custom_field&.id }
        .uniq
    rescue StandardError
      []
    end

    def uses_base_custom_field_values?(issue)
      issue.respond_to?(:custom_field_values) &&
        issue.method(:custom_field_values).owner == Redmine::Acts::Customizable::InstanceMethods
    rescue StandardError
      false
    end
  end
end
