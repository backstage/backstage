import{j as r,p as d}from"./iframe-CF0-AcsJ.js";import{$ as m}from"./Form-qBEmwpIx.js";import{$ as a}from"./Input-DYcndlzf.js";import{$ as s}from"./TextField-BaYMcc6m.js";import{F as o}from"./FieldError-C1nnMDQ0.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-D4RJMG6x.js";import"./useObjectRef-ZjImbC00.js";import"./useFormValidation-TmYy-rBX.js";import"./filterDOMProps-DsT7Nngk.js";import"./openLink-B85UO-Ar.js";import"./useFocusRing-dmcimH-L.js";import"./useHover-CXjPEJhp.js";import"./Hidden-BlahNl2H.js";import"./FieldError-PcCBnzsJ.js";import"./Text-DlwyDWL7.js";import"./Autocomplete-DcWY6L_N.js";import"./keyboard-BeHf6BLn.js";import"./getMetaValue-DDMPH0pv.js";import"./useEvent-BgD3jhnE.js";import"./useLabels-j2Tt06_b.js";import"./useLocalizedStringFormatter-o0rEkr52.js";import"./I18nProvider-CmJFJXK5.js";import"./useControlledState-CnBkzvGD.js";import"./Label-CHQuIh-q.js";import"./useTextField-Cit3z_sT.js";import"./useField-Bq0jLlmx.js";import"./useLabel-C-VH0Da_.js";import"./useFormReset-Bx1tEZL5.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
