import{j as r,p as d}from"./iframe-C4SoTSOG.js";import{$ as m}from"./Form-DHQ3qoMY.js";import{$ as a}from"./Input-DGyKJwRl.js";import{$ as s}from"./TextField-DI_CQt9z.js";import{F as o}from"./FieldError-B3ciMoXa.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-BlJL7LJd.js";import"./useObjectRef-B_ABXSrM.js";import"./useFormValidation-CSLNbQk-.js";import"./useFocusRing-DAI3fRj5.js";import"./useHover-CrFJdZUW.js";import"./Hidden-CHpNLTyZ.js";import"./FieldError-CAExgeM9.js";import"./Text-BsLTH3KJ.js";import"./Autocomplete-BO6NwEBG.js";import"./keyboard-BlEIJAE3.js";import"./getMetaValue-DCF01JJa.js";import"./useEvent-Bm2m3dxC.js";import"./useLabels-Dfa6q-dz.js";import"./useLocalizedStringFormatter-Ba1AUux0.js";import"./I18nProvider-n1GlmX1O.js";import"./useControlledState-oGOLnJed.js";import"./Label-CE8CXatf.js";import"./useTextField-BSseQUHL.js";import"./useField-BG6RfOy9.js";import"./useLabel-_Hyy4RBr.js";import"./useFormReset-Cb2GwmrN.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
