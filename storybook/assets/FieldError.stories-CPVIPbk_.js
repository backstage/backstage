import{j as r,p as d}from"./iframe-BQijJ9-k.js";import{$ as m}from"./Form-BtTJ14jK.js";import{$ as a}from"./Input-C_zcy0BL.js";import{$ as s}from"./TextField-qyHw_hus.js";import{F as o}from"./FieldError-uMVOrALw.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-yf_V4vf2.js";import"./useObjectRef-Bj0NYKXY.js";import"./useFormValidation-Dv6BjgY0.js";import"./filterDOMProps-CGFj5bSJ.js";import"./openLink-DedvWc5P.js";import"./useFocusRing-64vOhNoL.js";import"./useHover-BOfuEraN.js";import"./Hidden-94En2gfb.js";import"./FieldError-BDFAfB9v.js";import"./Text-CjlfHrEA.js";import"./Autocomplete-DDvJ8X4E.js";import"./keyboard-CG4FtGqb.js";import"./getMetaValue-yeooMvCv.js";import"./useEvent-Td0jysE3.js";import"./useLabels-DmcuRGG6.js";import"./useLocalizedStringFormatter-SklBqRCO.js";import"./I18nProvider-CFeBLniN.js";import"./useControlledState-Bk2X0dYt.js";import"./Label-R4P5q3yg.js";import"./useTextField-BHRZiyzt.js";import"./useField-DrDyU4xN.js";import"./useLabel-DTcPSjUS.js";import"./useFormReset-tQ6hd5Bl.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
