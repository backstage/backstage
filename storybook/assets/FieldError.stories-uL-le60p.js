import{j as r,p as d}from"./iframe-CkqJZGvY.js";import{$ as m}from"./Form-DIPDVxv4.js";import{$ as a}from"./Input-BHoMS8C-.js";import{$ as s}from"./TextField-BLJNjk_y.js";import{F as o}from"./FieldError-DIKc8i7Q.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-DsH8sGvN.js";import"./useObjectRef-CMKNLBoL.js";import"./useFormValidation-CZI4Zeaj.js";import"./useFocusRing-COlkqzqE.js";import"./useHover-DOe1KWLZ.js";import"./Hidden-QgXhmrcT.js";import"./FieldError-BeeGi-xm.js";import"./Text-CAgj7O54.js";import"./Autocomplete-BquPgDWq.js";import"./keyboard-Dt_arOxy.js";import"./getMetaValue-D9X3JnCC.js";import"./useEvent-DGa4sAUp.js";import"./useLabels-UsdVi2gA.js";import"./useLocalizedStringFormatter-C0dTqPlX.js";import"./I18nProvider-Blwe62IV.js";import"./useControlledState-D_trVoOQ.js";import"./Label-CbgCh6zL.js";import"./useTextField-BbtpqsYx.js";import"./useField-BkDcI3Kh.js";import"./useLabel-D72IU8Oa.js";import"./useFormReset-D-JohH6R.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
