import{j as r,p as d}from"./iframe-qNBXTBGT.js";import{$ as m}from"./Form-hlfeQKe8.js";import{$ as a}from"./Input-C9o6muHS.js";import{$ as s}from"./TextField-DC7s-wrh.js";import{F as o}from"./FieldError-Y09aQm52.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-AVybiMw9.js";import"./useObjectRef-BNmeZnT9.js";import"./useFormValidation-DNu7DYar.js";import"./filterDOMProps-BShFhimH.js";import"./openLink-BtHwOCBM.js";import"./useFocusRing-ltuK6PlH.js";import"./useHover-BBsnYm7C.js";import"./Hidden-BKAu-Ii0.js";import"./FieldError-BdhJ7-Iz.js";import"./Text-BFfpmGLN.js";import"./Autocomplete-BGv4kW_O.js";import"./keyboard-CqglXOwO.js";import"./getMetaValue-B-KgIa3m.js";import"./useEvent-DzIqikJR.js";import"./useLabels-BcSFV1vO.js";import"./useLocalizedStringFormatter-tQEn5Wpb.js";import"./I18nProvider-dL-lQI6s.js";import"./useControlledState-BQBnTp-X.js";import"./Label-hx9_i2tY.js";import"./useTextField-Dn18VGu6.js";import"./useField-CU9kimLy.js";import"./useLabel-DOqNDUlS.js";import"./useFormReset-DioD36uQ.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
