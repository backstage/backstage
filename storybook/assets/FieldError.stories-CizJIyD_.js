import{j as r,p as d}from"./iframe-lfC7jl7C.js";import{$ as m}from"./Form-ArQAZ6_E.js";import{$ as a}from"./Input-vJOiGMx9.js";import{$ as s}from"./TextField-C0SGGaa-.js";import{F as o}from"./FieldError-BG8uIdlE.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-C8LdJ9dx.js";import"./useObjectRef-BiwgDkDQ.js";import"./useFormValidation-BSs-c7mv.js";import"./filterDOMProps-48ztgx5K.js";import"./useFocusRing-DLd5cX_d.js";import"./useHover-B68UpH1p.js";import"./Hidden-BHmxfTe0.js";import"./FieldError-B1DdYFeT.js";import"./Text-Dv8EWiYG.js";import"./Autocomplete-DzGfDvPY.js";import"./keyboard-NuACM1MS.js";import"./getMetaValue-BGAt79xR.js";import"./useEvent-Dg4TUMfE.js";import"./useLabels-CDykKoxK.js";import"./useLocalizedStringFormatter-CnQZp5r9.js";import"./I18nProvider-DLFDxFCu.js";import"./useControlledState-DeK50EMv.js";import"./Label-DB7UZ7a6.js";import"./useTextField-BYZu9MJz.js";import"./useField-DOiRgfMx.js";import"./useLabel-DrYRmrvF.js";import"./useFormReset-0TgbE_6r.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
})`,...t.input.parameters?.docs?.source}}};const O=["WithServerValidation","WithCustomMessage","WithRenderProp"];export{i as WithCustomMessage,t as WithRenderProp,e as WithServerValidation,O as __namedExportsOrder};
