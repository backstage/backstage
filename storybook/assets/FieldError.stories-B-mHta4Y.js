import{j as r,p as d}from"./iframe-Czp0IO4u.js";import{$ as m}from"./Form-BfB1zb3N.js";import{$ as a}from"./Input-CFhq98jR.js";import{$ as s}from"./TextField-CUXa8sFu.js";import{F as o}from"./FieldError-BAoVE3e9.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-CbZ_h1rv.js";import"./useObjectRef-DXxi5bBR.js";import"./useFormValidation-BYyOAb3y.js";import"./filterDOMProps-ZnuvTNwl.js";import"./openLink-Tes_WLqJ.js";import"./useFocusRing-DA2zG5Jq.js";import"./useHover-C_LVEcsq.js";import"./Hidden-CnT28KOj.js";import"./FieldError-BcxZEjRU.js";import"./Text-DXyEhtcs.js";import"./Autocomplete-mhoi6l2P.js";import"./keyboard-CSQ3DPOz.js";import"./getMetaValue-Dt6yCD7g.js";import"./useEvent-A7SmS-55.js";import"./useLabels-CpRbVLON.js";import"./useLocalizedStringFormatter-C9FnnIcl.js";import"./I18nProvider-BRg3Om4T.js";import"./useControlledState-BSU4l54r.js";import"./Label-DLAdbHi7.js";import"./useTextField-BTz5W8lo.js";import"./useField-BXqBnHc2.js";import"./useLabel-DWgpaGaQ.js";import"./useFormReset-Dww6ZB3l.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
