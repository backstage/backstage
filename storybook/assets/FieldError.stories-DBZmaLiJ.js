import{j as r,p as d}from"./iframe-CD2zXzcs.js";import{$ as m}from"./Form-B7GEKlDv.js";import{$ as a}from"./Input-DvwOjczd.js";import{$ as s}from"./TextField-B7GXGiTC.js";import{F as o}from"./FieldError-BiXKWF8h.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-Cj-oO68f.js";import"./useObjectRef-DJRh9JGT.js";import"./useFormValidation-UnarOL8N.js";import"./filterDOMProps-Umtix6XL.js";import"./openLink-BXXgcBlN.js";import"./useFocusRing-W3-tBIz4.js";import"./useHover-B3zKue9k.js";import"./Hidden-CrgFtWjX.js";import"./FieldError-DZpOcghp.js";import"./Text-BRGDf89B.js";import"./Autocomplete-Yp-3bB0I.js";import"./keyboard-CSdOPl3x.js";import"./getMetaValue-mx_gdn-H.js";import"./useEvent-D-5YRUsj.js";import"./useLabels-BNWSunDM.js";import"./useLocalizedStringFormatter-DJWG3Vhf.js";import"./I18nProvider-C7ftY33w.js";import"./useControlledState-CRXFSynv.js";import"./Label-ChYh3kUK.js";import"./useTextField-DKtq2jTo.js";import"./useField-CoyaFY-a.js";import"./useLabel-WQDOiWnm.js";import"./useFormReset-CmlNva1e.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
