import{j as r,p as d}from"./iframe-szdneZM6.js";import{$ as m}from"./Form-DnqVCRvH.js";import{$ as a}from"./Input-C9RyuZJQ.js";import{$ as s}from"./TextField-B8poMA9c.js";import{F as o}from"./FieldError-CSKyP-uV.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-C4RF0IDF.js";import"./useObjectRef-DE3N0whz.js";import"./useFormValidation-DWs_1SHI.js";import"./filterDOMProps-BJlnOkd3.js";import"./openLink-B_YCBKfk.js";import"./useFocusRing-BHhgOeCh.js";import"./useHover-DIAovsWe.js";import"./Hidden-DFwQ9UX0.js";import"./FieldError-BJwQujeb.js";import"./Text-CvBc0KHR.js";import"./Autocomplete-BasfD70z.js";import"./keyboard-kZmoO_aD.js";import"./getMetaValue-D7IbL65h.js";import"./useEvent-CgqPwiY2.js";import"./useLabels-x64S6SgS.js";import"./useLocalizedStringFormatter-BGf6GPwz.js";import"./I18nProvider-CtnnjpJf.js";import"./useControlledState-D3yyAaAc.js";import"./Label-CndCL8qM.js";import"./useTextField-DvffCEau.js";import"./useField-S3pBwUXN.js";import"./useLabel-B6TXdGMb.js";import"./useFormReset-BKzhaGy-.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
