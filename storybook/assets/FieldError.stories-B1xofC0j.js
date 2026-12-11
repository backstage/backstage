import{j as r,p as d}from"./iframe-DxMl12f0.js";import{$ as m}from"./Form-pdnkPNCy.js";import{$ as a}from"./Input-Dhy4GcVV.js";import{$ as s}from"./TextField-x3No0Xao.js";import{F as o}from"./FieldError-BZ6bYIV-.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-3NL5k6MD.js";import"./useObjectRef-DkL9ubw7.js";import"./useFormValidation-BWh7_wQn.js";import"./useFocusRing-BUeBOB9T.js";import"./useHover-9R4RWvxN.js";import"./Hidden-CNVj1O9n.js";import"./FieldError-DOD1FWzb.js";import"./Text-Die52xPO.js";import"./Autocomplete-DfvYa7ls.js";import"./keyboard-CnDC_pr8.js";import"./getMetaValue-0DfvLMPS.js";import"./useEvent-B7TG6soD.js";import"./useLabels-zLztKJui.js";import"./useLocalizedStringFormatter-BptuCW3L.js";import"./I18nProvider-UDqz1BBj.js";import"./useControlledState-CB_Dp0WN.js";import"./Label-DO3oNf8-.js";import"./useTextField-CbfIhMM7.js";import"./useField-Dsdiaa5J.js";import"./useLabel-BboIV_hU.js";import"./useFormReset-DfraqcsO.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
