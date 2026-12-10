import{j as r,p as d}from"./iframe-Xqj5exDl.js";import{$ as m}from"./Form-C9ttHEA-.js";import{$ as a}from"./Input-uoXY3mGi.js";import{$ as s}from"./TextField-DIfbI-Os.js";import{F as o}from"./FieldError-CG0auzlJ.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-aMtN-DCR.js";import"./useObjectRef-Bhc-SuuZ.js";import"./useFormValidation-HoBlKYJx.js";import"./useFocusRing-Cvkhu5_n.js";import"./useHover-Dd2UVNmq.js";import"./Hidden-Rzz-Q1wq.js";import"./FieldError-DX9Ep3Hk.js";import"./Text-CwgddkcI.js";import"./Autocomplete-BmwSGCcT.js";import"./keyboard-DH3GCBV_.js";import"./getMetaValue-ymXTSrnr.js";import"./useEvent-BxtZrWBg.js";import"./useLabels-Cewbn2iM.js";import"./useLocalizedStringFormatter-DIEvXaPr.js";import"./I18nProvider-DHf_0bRa.js";import"./useControlledState-GUtw7vz7.js";import"./Label-C-tcBRit.js";import"./useTextField-05JqLQEY.js";import"./useField-B3QpaPWr.js";import"./useLabel-sgdGvkTj.js";import"./useFormReset-BBTjbgLY.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
