import{j as r,p as d}from"./iframe-CPGc5Cov.js";import{$ as m}from"./Form-DDejUdvM.js";import{$ as a}from"./Input-OjzSNu-_.js";import{$ as s}from"./TextField-jCSOF-dU.js";import{F as o}from"./FieldError-Cw87BQsu.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-CowOA-JB.js";import"./useObjectRef-C7k0GMx_.js";import"./useFormValidation-CWc-f6i6.js";import"./filterDOMProps-Biidl7th.js";import"./useFocusRing-C4k90H3m.js";import"./useHover-YFf1pBw4.js";import"./Hidden-EVfg7Vhi.js";import"./FieldError-XE9QzkB8.js";import"./Text-bV3UBMM0.js";import"./Autocomplete-Cteslgfz.js";import"./keyboard-DCeO5tSR.js";import"./getMetaValue-C7D8BktZ.js";import"./useEvent-05nWTenP.js";import"./useLabels-HTPtnWFp.js";import"./useLocalizedStringFormatter-uy48gvw7.js";import"./I18nProvider-BGQ68X8s.js";import"./useControlledState-DC0w6E4y.js";import"./Label-DAKYW3Pc.js";import"./useTextField-BpCZ_G8w.js";import"./useField-BEnLTNCl.js";import"./useLabel-D_gu7v2A.js";import"./useFormReset-Rs1mk6r1.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
