import{j as r,p as d}from"./iframe-DkKyqtnf.js";import{$ as m}from"./Form-ClJG4eHa.js";import{$ as a}from"./Input-Mk-AoW35.js";import{$ as s}from"./TextField-BEUWhp35.js";import{F as o}from"./FieldError-B0k2KnUW.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-DAGpLBEk.js";import"./useObjectRef-D8wa8JNz.js";import"./useFormValidation-BdSyZ4Ng.js";import"./filterDOMProps-DcWVPh56.js";import"./openLink-DpG4Olxn.js";import"./useFocusRing-vAAO4-NG.js";import"./useHover-D7f4NjlW.js";import"./Hidden-DqQ5SiCo.js";import"./FieldError-DoGHD4hW.js";import"./Text-BRu7yDr7.js";import"./Autocomplete-EYIpyDFO.js";import"./keyboard-zrZI_m1Z.js";import"./getMetaValue-BR4Hvyy1.js";import"./useEvent-tXgZS-rl.js";import"./useLabels-C8sp1NFZ.js";import"./useLocalizedStringFormatter-lKZK9_-n.js";import"./I18nProvider-DLmjN-vw.js";import"./useControlledState-D6vuqDcP.js";import"./Label-CrQC5z4q.js";import"./useTextField-BkB3EpSa.js";import"./useField-aeYUTy41.js";import"./useLabel-DzPhVi9R.js";import"./useFormReset-DIyIuVsk.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
