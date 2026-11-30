import{j as r,p as d}from"./iframe-DIzYURGG.js";import{$ as m}from"./Form-CTHDs5z1.js";import{$ as a}from"./Input-D4_OaF__.js";import{$ as s}from"./TextField-CBq6ue0h.js";import{F as o}from"./FieldError-CiokE4UH.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-FgNK-sm7.js";import"./useObjectRef-FSePOMhg.js";import"./useFormValidation-BxEH0CKc.js";import"./useFocusRing-TBIsaLVv.js";import"./useHover-D7PZX99R.js";import"./Hidden-GK-Rjt_t.js";import"./FieldError-Dz1nxYLj.js";import"./Text-CI3B43TC.js";import"./Autocomplete-BIIUzVdf.js";import"./keyboard-CdOHRj_l.js";import"./getMetaValue-Bwz7Cfv8.js";import"./useEvent-CviFQiuz.js";import"./useLabels-QXAi95_M.js";import"./useLocalizedStringFormatter-B_49vyGG.js";import"./I18nProvider-qljaVBei.js";import"./useControlledState-CV0D2RHG.js";import"./Label-Ctqo5m3A.js";import"./useTextField-BJ6Jvvlh.js";import"./useField-CYgnpRXP.js";import"./useLabel-DdQ5fd5f.js";import"./useFormReset-BnP59B3r.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
