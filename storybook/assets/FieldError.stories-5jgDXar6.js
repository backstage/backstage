import{j as r,p as d}from"./iframe-CCmbtHkd.js";import{$ as m}from"./Form-BJFn3kRL.js";import{$ as a}from"./Input-BmbijFw-.js";import{$ as s}from"./TextField-B7Hdnm6d.js";import{F as o}from"./FieldError-Cp_LwT9p.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-DXiOxQAM.js";import"./useObjectRef-ChiROROT.js";import"./useFormValidation-CQP2143b.js";import"./filterDOMProps-Dtayo38N.js";import"./openLink-Df-HDoBh.js";import"./useFocusRing-DdQYL9Tw.js";import"./useHover-D9bATm2k.js";import"./Hidden-DkKRqrky.js";import"./FieldError-fwvbOD4s.js";import"./Text-Bz3jsYay.js";import"./Autocomplete-rl15AFxe.js";import"./keyboard-CSTRwf_e.js";import"./getMetaValue-BEted3jP.js";import"./useEvent-DHWz9q34.js";import"./useLabels-BSVd0Nkd.js";import"./useLocalizedStringFormatter-OTnvAE5o.js";import"./I18nProvider-K3A6EqLd.js";import"./useControlledState-CZPpSca_.js";import"./Label-D4hQ9kpa.js";import"./useTextField-o0a3Xsbp.js";import"./useField-DAQdefsD.js";import"./useLabel-DfRnM2A-.js";import"./useFormReset-Cn2joQqv.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
