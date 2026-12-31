---
'@backstage/ui': patch
---

Added an optional `useTranslation` hook to `BUIProvider` for translating built-in labels, placeholders, and accessible names. Table pagination supports reordered ranges and language-specific plural forms. Components use English defaults for missing translations.

**Affected components:** Alert, Button, ButtonIcon, CheckboxGroup, Combobox, DatePicker, DateRangePicker, Dialog, Header, List, Menu, NumberField, PasswordField, PluginHeader, RadioGroup, SearchAutocomplete, SearchField, Select, Slider, Table, TablePagination, Tabs, TextAreaField, TextField
