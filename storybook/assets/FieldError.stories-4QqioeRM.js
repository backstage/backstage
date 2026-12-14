import{j as r,p as d}from"./iframe-CTv_ThWl.js";import{$ as m}from"./Form-PhZJMBPW.js";import{$ as a}from"./Input-CG2VcQt1.js";import{$ as s}from"./TextField-BMKZZnMo.js";import{F as o}from"./FieldError-CGAd_CPV.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-DFtPqwza.js";import"./useObjectRef-BqhUOl2T.js";import"./useFormValidation-CBh_IGxZ.js";import"./useFocusRing-x6gNxpEG.js";import"./useHover-CIyqVL-0.js";import"./Hidden-BbcvXWe8.js";import"./FieldError-B_rm_wNt.js";import"./Text-CkTk1pxt.js";import"./Autocomplete-CFLhzt1p.js";import"./keyboard-yaq_Wh2_.js";import"./getMetaValue-BQS3TXIf.js";import"./useEvent-CqFob8BR.js";import"./useLabels-BF7nFqCN.js";import"./useLocalizedStringFormatter-DsPw48O8.js";import"./I18nProvider-DHc0m-Xj.js";import"./useControlledState-CkN4iPZj.js";import"./Label-S_keZ4tA.js";import"./useTextField-CooF2WiG.js";import"./useField-D2arO3pR.js";import"./useLabel-CB8v1dV4.js";import"./useFormReset-Hp1rPbJD.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
