import{j as r,p as d}from"./iframe-Dp8v_Dt_.js";import{$ as m}from"./Form-DrCmL0HC.js";import{$ as a}from"./Input-Bcj6wd7-.js";import{$ as s}from"./TextField-bjCgMQH1.js";import{F as o}from"./FieldError-eoSg9Ae0.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-D1dem5_e.js";import"./useObjectRef-BMdFgWXI.js";import"./useFormValidation-WOi7iJj1.js";import"./useFocusRing-CNs5ucQU.js";import"./useHover-BdZPAHzo.js";import"./Hidden-9zpKJfme.js";import"./FieldError-CZvA-lp5.js";import"./Text-DahvfHRC.js";import"./Autocomplete-5WhRL4G-.js";import"./keyboard-Dz6S-Gu9.js";import"./getMetaValue-Bp2OJ99Z.js";import"./useEvent-DIIndjC0.js";import"./useLabels-D08yq33g.js";import"./useLocalizedStringFormatter-hxGdwEx3.js";import"./I18nProvider-sGzTRj-X.js";import"./useControlledState-C1VxP1c0.js";import"./Label-CnFis3UY.js";import"./useTextField-DnGJViow.js";import"./useField-B30HK8Bm.js";import"./useLabel-DofGnKws.js";import"./useFormReset-D8QaXzcf.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
