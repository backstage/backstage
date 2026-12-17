import{j as r,p as d}from"./iframe-BFv1KBRp.js";import{$ as m}from"./Form-atPaLSMK.js";import{$ as a}from"./Input-DtocqcLj.js";import{$ as s}from"./TextField-CcKEl7XA.js";import{F as o}from"./FieldError-BDBasz6e.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-BeXR6yW7.js";import"./useObjectRef-CwKriYXh.js";import"./useFormValidation-BdhLEP9E.js";import"./filterDOMProps-CpvZMjAh.js";import"./openLink-J4TW872W.js";import"./useFocusRing-BtxMrs4Y.js";import"./useHover-5yLYWVSb.js";import"./Hidden-BXeSsnUB.js";import"./FieldError-eRSuw9aN.js";import"./Text-BR4A0IVh.js";import"./Autocomplete-CPP2g-LV.js";import"./keyboard-DTejeXiH.js";import"./getMetaValue-wJYx8Y2w.js";import"./useEvent-B_O6AS8A.js";import"./useLabels-B7pOfBFj.js";import"./useLocalizedStringFormatter-edVEQ9Pz.js";import"./I18nProvider-BJd2_UjS.js";import"./useControlledState-DyVL--oe.js";import"./Label-BWX2huP6.js";import"./useTextField-DF2CJyAW.js";import"./useField-CUnL-MfR.js";import"./useLabel-B42r5W8T.js";import"./useFormReset-Bawhk7yk.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
