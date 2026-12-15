import{j as r,p as d}from"./iframe-BZBObgiA.js";import{$ as m}from"./Form-DSSo4aPR.js";import{$ as a}from"./Input-DX-LHEfK.js";import{$ as s}from"./TextField-Dj3hKRUP.js";import{F as o}from"./FieldError-Dqtn5ez3.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-C1B7bEcI.js";import"./useObjectRef-DBH6oAW6.js";import"./useFormValidation-CkLdtmJO.js";import"./useFocusRing-DsawDYzN.js";import"./useHover-CCuEBajy.js";import"./Hidden-Bx8Iwlrt.js";import"./FieldError-Dh2uc9YY.js";import"./Text-C6PD2cjL.js";import"./Autocomplete-DYvvqcA_.js";import"./keyboard-BIa5TKPO.js";import"./getMetaValue-DLcarffs.js";import"./useEvent-DdzNvOB2.js";import"./useLabels-BSrgJ2w7.js";import"./useLocalizedStringFormatter-HOb1rXIt.js";import"./I18nProvider-dShRF4M4.js";import"./useControlledState-CDwW8Mx5.js";import"./Label-DjVxMlQz.js";import"./useTextField-DdnD8BsQ.js";import"./useField-jH5ux3rL.js";import"./useLabel-Bxw0mHd3.js";import"./useFormReset-Dquwb-DL.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
