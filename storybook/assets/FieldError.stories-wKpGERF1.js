import{j as r,p as d}from"./iframe-CRjrwID-.js";import{$ as m}from"./Form-Bcddjqbw.js";import{$ as a}from"./Input-BqAcegma.js";import{$ as s}from"./TextField-CprmCVQu.js";import{F as o}from"./FieldError-DbuhsoyR.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-DmQ-QJ-d.js";import"./useObjectRef-DbrC0llN.js";import"./useFormValidation-DUNMjiiM.js";import"./filterDOMProps-CN8wdF8k.js";import"./openLink-C3dJP0L_.js";import"./useFocusRing-NMPcwY3b.js";import"./useHover-CrD7AjFm.js";import"./Hidden-6xcQ2Fas.js";import"./FieldError-BJimYw_c.js";import"./Text-DIc11uZc.js";import"./Autocomplete-DdtBy75r.js";import"./keyboard-BpMEnyv5.js";import"./getMetaValue-BxwAhwpS.js";import"./useEvent-BnsCjMZX.js";import"./useLabels-BTASKy6R.js";import"./useLocalizedStringFormatter-CJokMB1j.js";import"./I18nProvider-BH6PJIns.js";import"./useControlledState-DYeQ9Pdm.js";import"./Label-B7Ys711R.js";import"./useTextField-0fD1HYos.js";import"./useField-DX9HNayf.js";import"./useLabel-Cilm6wZy.js";import"./useFormReset-D6XNO2yS.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
