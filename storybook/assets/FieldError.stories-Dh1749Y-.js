import{j as r,p as d}from"./iframe-CzZVRZU0.js";import{$ as m}from"./Form-0kPJ4PGr.js";import{$ as a}from"./Input-BPVCoMtl.js";import{$ as s}from"./TextField-Orwj6J-k.js";import{F as o}from"./FieldError-B4HY2b4Y.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-DZzIAWh6.js";import"./useObjectRef-89ppGZMi.js";import"./useFormValidation-FH_BCTO6.js";import"./filterDOMProps-B6383Y8d.js";import"./openLink-DRaBfkjW.js";import"./useFocusRing-B2jgP_4t.js";import"./useHover-Cyo48DyX.js";import"./Hidden-CfnUyM6O.js";import"./FieldError-BMa8oAnD.js";import"./Text-DpKbUHzE.js";import"./Autocomplete-BpuYjQDT.js";import"./keyboard-Cwxaexf1.js";import"./getMetaValue-BkI76IN5.js";import"./useEvent-CPuBRcFg.js";import"./useLabels-CPcf_iMk.js";import"./useLocalizedStringFormatter-CWCoYjmq.js";import"./I18nProvider-B_1hUxlj.js";import"./useControlledState-C9eLga7j.js";import"./Label-BK92ZW1H.js";import"./useTextField-C_Yi-0WY.js";import"./useField-CTTB1jZe.js";import"./useLabel-BfCeF3Og.js";import"./useFormReset-C10R9QET.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
