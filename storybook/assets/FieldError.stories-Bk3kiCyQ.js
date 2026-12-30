import{j as r,p as d}from"./iframe-C4wVI7WI.js";import{$ as m}from"./Form-C_HC_1TY.js";import{$ as a}from"./Input-CLFXNd4k.js";import{$ as s}from"./TextField-CjS2TqKG.js";import{F as o}from"./FieldError-CYHQZgOK.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-ewblzD25.js";import"./useObjectRef-uwqfHyYc.js";import"./useFormValidation-BFmE7M-X.js";import"./filterDOMProps-QGhhLGBE.js";import"./openLink-DZkKvTMJ.js";import"./useFocusRing-DMYPntq8.js";import"./useHover-o6TVWPXr.js";import"./Hidden-bWly5PMe.js";import"./FieldError-CuEW9hCP.js";import"./Text-D3_y0yIJ.js";import"./Autocomplete-CY4Cay2a.js";import"./keyboard-BSbkXNQv.js";import"./getMetaValue-kpcALUvU.js";import"./useEvent-yhy09s3Z.js";import"./useLabels-CwIOiY75.js";import"./useLocalizedStringFormatter-B-k9SysJ.js";import"./I18nProvider-CFzOFQI9.js";import"./useControlledState-CYDoXxhW.js";import"./Label-o5WVDWpp.js";import"./useTextField-DanoWX2f.js";import"./useField-4Xh7EN7I.js";import"./useLabel-DmJkFqqm.js";import"./useFormReset-Cap0wDmy.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
