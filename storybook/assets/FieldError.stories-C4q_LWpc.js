import{j as r,p as d}from"./iframe-CKNy6aGM.js";import{$ as m}from"./Form-BZorKivr.js";import{$ as a}from"./Input-CzExoKiK.js";import{$ as s}from"./TextField-C99k2zZ_.js";import{F as o}from"./FieldError-Celw7cFB.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-75NEmdQi.js";import"./useObjectRef-C-5JtxzV.js";import"./useFormValidation-B-gCMkZA.js";import"./useFocusRing-cyKP6M4h.js";import"./useHover-DdHbntX2.js";import"./Hidden-COjCjqpM.js";import"./FieldError-Bd5LKR9n.js";import"./Text-Dpi-FiyH.js";import"./Autocomplete-PHKplMHI.js";import"./keyboard-Dtxrz7v8.js";import"./getMetaValue-J7iAOG7w.js";import"./useEvent-B4qS2khl.js";import"./useLabels-D8Tot-nq.js";import"./useLocalizedStringFormatter-Dn2W4nx_.js";import"./I18nProvider-BUyGKFuJ.js";import"./useControlledState-BcsFVVkk.js";import"./Label-Bc9gNGTW.js";import"./useTextField-CMdJmaAz.js";import"./useField-CH-7fGU6.js";import"./useLabel-CWVEEvCP.js";import"./useFormReset-2fuQT93q.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
