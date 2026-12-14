import{j as r,p as d}from"./iframe-DrKxG0dR.js";import{$ as m}from"./Form-COB716C3.js";import{$ as a}from"./Input-DY74WYnK.js";import{$ as s}from"./TextField-DgeEZoNV.js";import{F as o}from"./FieldError-CuEJxGnY.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-BUwAp83u.js";import"./useObjectRef-BNJU1xb9.js";import"./useFormValidation-B1BBUDNT.js";import"./useFocusRing-C3NXMVZ4.js";import"./useHover-CX-PYKQV.js";import"./Hidden-B4gYX-5R.js";import"./FieldError-YV87UuLz.js";import"./Text-C8pbo58h.js";import"./Autocomplete-CZwaVvUv.js";import"./keyboard-B1A4pBUD.js";import"./getMetaValue-DdY_cRuP.js";import"./useEvent-CwRPqqhp.js";import"./useLabels-Ct9DPrzm.js";import"./useLocalizedStringFormatter-Bji2yebE.js";import"./I18nProvider-CdJl1RNs.js";import"./useControlledState-Dgwihqcq.js";import"./Label-BxqZ_ZKL.js";import"./useTextField-DaPgqyee.js";import"./useField-CRTyxwFR.js";import"./useLabel-CBMsOdfj.js";import"./useFormReset-cU290hqo.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
