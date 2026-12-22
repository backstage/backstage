import{j as r,p as d}from"./iframe-XwtndbO8.js";import{$ as m}from"./Form-CpvJXGwi.js";import{$ as a}from"./Input-CJgYFk7e.js";import{$ as s}from"./TextField-paxNE1OO.js";import{F as o}from"./FieldError-DrPbSyNq.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-BhIf5lxl.js";import"./useObjectRef-BEP1v8vl.js";import"./useFormValidation-Bt4raY-V.js";import"./filterDOMProps-CpuExmp7.js";import"./openLink-BRPB1VdZ.js";import"./useFocusRing-CraH8IUt.js";import"./useHover-DIsnItk4.js";import"./Hidden-Bc8osCFO.js";import"./FieldError-DnsedeH4.js";import"./Text-Bbc03GtI.js";import"./Autocomplete-yznldr4O.js";import"./keyboard-DDlMMhDZ.js";import"./getMetaValue-BnQKwjI_.js";import"./useEvent-Cdt5XZO4.js";import"./useLabels-B9dVp-_0.js";import"./useLocalizedStringFormatter-gh-FmkTq.js";import"./I18nProvider-DJq88i7z.js";import"./useControlledState-1v6WQkue.js";import"./Label-B9lWQlbY.js";import"./useTextField-Dfsljon-.js";import"./useField-CZ5rorar.js";import"./useLabel-rfs9Oqx0.js";import"./useFormReset-B6VBHbji.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Form validationErrors={{
    demo: 'This is a server validation error.'
  }}>
      <TextField name="demo" style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start'
    }}>
        <Input />
        <FieldError />
      </TextField>
    </Form>
})`,...e.input.parameters?.docs?.source}}};i.input.parameters={...i.input.parameters,docs:{...i.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <TextField isInvalid validationBehavior="aria" style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start'
  }}>
      <Input />
      <FieldError>This is a custom error message.</FieldError>
    </TextField>
})`,...i.input.parameters?.docs?.source}}};t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <TextField isInvalid validationBehavior="aria" validate={() => 'This field is invalid'} style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start'
  }}>
      <Input />
      <FieldError>
        {({
        validationErrors
      }) => validationErrors.length > 0 ? validationErrors[0] : 'Field is invalid'}
      </FieldError>
    </TextField>
})`,...t.input.parameters?.docs?.source}}};const U=["WithServerValidation","WithCustomMessage","WithRenderProp"];export{i as WithCustomMessage,t as WithRenderProp,e as WithServerValidation,U as __namedExportsOrder};
