import{j as r,p as d}from"./iframe-CUQXiXDc.js";import{$ as m}from"./Form-Df2AOvc3.js";import{$ as a}from"./Input-D0UvTU4i.js";import{$ as s}from"./TextField-9acMV9AA.js";import{F as o}from"./FieldError-TYj6n641.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-BBP819Ef.js";import"./useObjectRef-dBJURrSR.js";import"./useFormValidation-DblS4Mrk.js";import"./useFocusRing-C5owfsOC.js";import"./useHover-DY71O5fu.js";import"./Hidden-DNavN75L.js";import"./FieldError-B7JrKZ0n.js";import"./Text-bku0U2bK.js";import"./Autocomplete-uv9m1sjD.js";import"./keyboard-CuWYVijM.js";import"./getMetaValue-7iKoEEAx.js";import"./useEvent-CAJadrIo.js";import"./useLabels-B56D7iEC.js";import"./useLocalizedStringFormatter-D4FP866s.js";import"./I18nProvider-C8KehtUU.js";import"./useControlledState-jAypMb1J.js";import"./Label-DnWFUGRq.js";import"./useTextField-BvEugBmY.js";import"./useField-CFTC5ENB.js";import"./useLabel-D2bgC4WL.js";import"./useFormReset-CxoX1L-x.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
