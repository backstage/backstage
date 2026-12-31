---
'@backstage/ui': minor
---

Added an optional `useTranslation` hook to `BUIProvider` for translating built-in labels, placeholders, and accessible names. Table pagination supports reordered ranges and language-specific plural forms. Components use English defaults for missing translations.

**Migration:**

`TablePaginationDefinition.propDefs.pageSizeOptions.default` now contains numbers. If you read the definition directly, use each number in place of `option.value` and let `TablePagination` generate translated labels. The `pageSizeOptions` prop still accepts both numeric sizes and custom labeled options.

**Affected components:** Alert, Button, ButtonIcon, CheckboxGroup, Combobox, DatePicker, DateRangePicker, Dialog, Header, List, Menu, NumberField, PasswordField, PluginHeader, RadioGroup, SearchAutocomplete, SearchField, Select, Slider, Table, TablePagination, Tabs, TextAreaField, TextField
