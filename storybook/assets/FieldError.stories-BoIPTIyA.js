import{j as r,p as d}from"./iframe-JKEAQgqv.js";import{$ as m}from"./Form-Do7ti_K4.js";import{$ as a}from"./Input-CgifBNMi.js";import{$ as s}from"./TextField-9p7ikTKN.js";import{F as o}from"./FieldError-DmV3uMb5.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-CFEXL_oF.js";import"./useObjectRef-CVQgzBmI.js";import"./useFormValidation-BZhTf37Q.js";import"./filterDOMProps-D3ytXdYl.js";import"./openLink-BHuhiuNo.js";import"./useFocusRing-DwEcJWft.js";import"./useHover-Yg3evMYN.js";import"./Hidden-hZYiuswn.js";import"./FieldError-D4GRAI4b.js";import"./Text-BGViSGi6.js";import"./Autocomplete-Cys9DygV.js";import"./keyboard-BIKt3saE.js";import"./getMetaValue-CCmEcMF9.js";import"./useEvent-yu4fs7K6.js";import"./useLabels-ATCUyhQ7.js";import"./useLocalizedStringFormatter-BbX7vCf8.js";import"./I18nProvider-2GEg0x1u.js";import"./useControlledState-Cl2jDhHE.js";import"./Label-CLLdin76.js";import"./useTextField-D9NV1u7S.js";import"./useField-DM8VdVS4.js";import"./useLabel-BseNi7VN.js";import"./useFormReset-CKGR-EuH.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
