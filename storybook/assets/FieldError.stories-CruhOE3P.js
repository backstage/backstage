import{j as r,p as d}from"./iframe-DEE2ntX9.js";import{$ as m}from"./Form-BYMvuxY7.js";import{$ as a}from"./Input-CaPuF-Ig.js";import{$ as s}from"./TextField-CT9nr4OQ.js";import{F as o}from"./FieldError-qF0QkG2J.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-B1B27vMU.js";import"./useObjectRef-DuWtVpWa.js";import"./useFormValidation-D8gN3-JM.js";import"./useFocusRing-nhQpDwi9.js";import"./useHover-BKxoqtDF.js";import"./Hidden-B-8ILQrm.js";import"./FieldError-DPPDBguU.js";import"./Text-1D7x-RoI.js";import"./Autocomplete-CDXZFB2e.js";import"./keyboard-DmcBtrHf.js";import"./getMetaValue-DAjHZOEB.js";import"./useEvent-BHozn2gW.js";import"./useLabels-DSIwTtOS.js";import"./useLocalizedStringFormatter-BNnOGBsH.js";import"./I18nProvider-i9_XOPpi.js";import"./useControlledState--PPa3adX.js";import"./Label-BKfkKIGK.js";import"./useTextField-CCXi07HR.js";import"./useField-C8P-fTjo.js";import"./useLabel-bP1Bvbai.js";import"./useFormReset-Ccaa2yR_.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
})`,...t.input.parameters?.docs?.source}}};const w=["WithServerValidation","WithCustomMessage","WithRenderProp"];export{i as WithCustomMessage,t as WithRenderProp,e as WithServerValidation,w as __namedExportsOrder};
