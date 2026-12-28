import{j as r,p as d}from"./iframe-Cwfxd84X.js";import{$ as m}from"./Form-C0SSutFR.js";import{$ as a}from"./Input-LVIIdFq5.js";import{$ as s}from"./TextField-CbyS1b5N.js";import{F as o}from"./FieldError-DNIWAVqA.js";import"./preload-helper-PPVm8Dsz.js";import"./utils--IbwqUh5.js";import"./useObjectRef-wLxJ2QXz.js";import"./useFormValidation-BF_FL5kL.js";import"./filterDOMProps-SqVBlljH.js";import"./openLink-obHgafK9.js";import"./useFocusRing-ct1I2PsY.js";import"./useHover-F-Zqyvov.js";import"./Hidden-iRYWaPAD.js";import"./FieldError-om5yaKmb.js";import"./Text-BGYnJflu.js";import"./Autocomplete-DqO2nQ0O.js";import"./keyboard-BwU5vcMZ.js";import"./getMetaValue-Ct4QwshI.js";import"./useEvent-BlEDANHD.js";import"./useLabels-BLdhqOvE.js";import"./useLocalizedStringFormatter-C1CL9Wk2.js";import"./I18nProvider-Cduov8vt.js";import"./useControlledState-RoRNj7bX.js";import"./Label-D9bWv_1J.js";import"./useTextField-K72aLM5z.js";import"./useField-CMrRMUKV.js";import"./useLabel-CJ4begaz.js";import"./useFormReset-DTe8unGZ.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
