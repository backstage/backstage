import{j as r,p as d}from"./iframe-DFggDLQ0.js";import{$ as m}from"./Form-CU6SZMDp.js";import{$ as a}from"./Input-C7SURyV7.js";import{$ as s}from"./TextField-BEbQ27W1.js";import{F as o}from"./FieldError-GTnu8o0K.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-BDeqIYzX.js";import"./useObjectRef-LOFLeKVf.js";import"./useFormValidation-CmttTq9L.js";import"./filterDOMProps-DsciZ2qO.js";import"./openLink-Du8f0m7Z.js";import"./useFocusRing-BC2_2NH6.js";import"./useHover-7tp7dFT9.js";import"./Hidden-DUewrXHX.js";import"./FieldError-D63-lqga.js";import"./Text-BlMVpQ4S.js";import"./Autocomplete-D3AVBBZj.js";import"./keyboard-Xk34DOS4.js";import"./getMetaValue-Bp1S9QOC.js";import"./useEvent-CkI3C8TI.js";import"./useLabels-C6mJ--EZ.js";import"./useLocalizedStringFormatter-T1mfzzll.js";import"./I18nProvider-By0Dn4kf.js";import"./useControlledState-MG1RLIL1.js";import"./Label-D885-jyb.js";import"./useTextField-DjysM43F.js";import"./useField-CjLtPWWt.js";import"./useLabel-d-scpnUk.js";import"./useFormReset-DdZ9-sEt.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
