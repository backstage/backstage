import{j as r,p as d}from"./iframe-D67aw3Li.js";import{$ as m}from"./Form-BBrRao7x.js";import{$ as a}from"./Input-Zr89ATx2.js";import{$ as s}from"./TextField-DQiJWqOC.js";import{F as o}from"./FieldError-MrL9hl2W.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-DRb9aJws.js";import"./useObjectRef-e7rBfUPJ.js";import"./useFormValidation-CgJBA2ru.js";import"./useFocusRing-BMSgxXCE.js";import"./useHover-DovdLoWK.js";import"./Hidden-BjsKWBoL.js";import"./FieldError-CfrQPz9t.js";import"./Text-LbNH5eUg.js";import"./Autocomplete-Bm5AVa-9.js";import"./keyboard-CXx2KJ4q.js";import"./getMetaValue-Dx0ybEQ7.js";import"./useEvent-6Sqq1tOg.js";import"./useLabels-DEnQVAHq.js";import"./useLocalizedStringFormatter-DhfF7mQc.js";import"./I18nProvider-DlK0tiUW.js";import"./useControlledState-BNnTBjpA.js";import"./Label-BtNbF6bG.js";import"./useTextField-CepjMLxZ.js";import"./useField-B9NZ-Opq.js";import"./useLabel-D_59008U.js";import"./useFormReset-Dyi0yCq-.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
