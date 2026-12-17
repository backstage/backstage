import{j as r,p as d}from"./iframe-jjS6eylU.js";import{$ as m}from"./Form-DV-h08TX.js";import{$ as a}from"./Input-BeLXmAx-.js";import{$ as s}from"./TextField-CvxLrsL7.js";import{F as o}from"./FieldError-DAkAA5mj.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-CgYfUuxp.js";import"./useObjectRef-D2Ev3rzQ.js";import"./useFormValidation-Dln0gpNc.js";import"./filterDOMProps-D8vGlrkp.js";import"./openLink-DbbFQ-i4.js";import"./useFocusRing-Ci208nbI.js";import"./useHover-CXpcPMUR.js";import"./Hidden-ChOPstBT.js";import"./FieldError-BXDDzOwG.js";import"./Text-JkIJn8ai.js";import"./Autocomplete-B_P_x4cC.js";import"./keyboard-C0siUIgK.js";import"./getMetaValue-CDNIumLV.js";import"./useEvent-Dj5VW9VC.js";import"./useLabels-B0nMMSsU.js";import"./useLocalizedStringFormatter-BzwAzKGx.js";import"./I18nProvider-rnOrZR3I.js";import"./useControlledState-BNPefBBH.js";import"./Label-Cp4PCFaA.js";import"./useTextField-C6_wa5_y.js";import"./useField-BAWp1ItM.js";import"./useLabel-B22XEMGN.js";import"./useFormReset-B5Da2p3N.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
