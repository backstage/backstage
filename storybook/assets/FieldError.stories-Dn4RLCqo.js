import{j as r,p as d}from"./iframe-BNlXRYEK.js";import{$ as m}from"./Form-Bm-satSB.js";import{$ as a}from"./Input-C-FT9x8q.js";import{$ as s}from"./TextField-C5w3gsnL.js";import{F as o}from"./FieldError-Dd8XP4oh.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-BOTVp6ol.js";import"./useObjectRef-DbuQ1aef.js";import"./useFormValidation-BrMqOWF3.js";import"./filterDOMProps-B5pX-HQm.js";import"./openLink-AYZy-tfI.js";import"./useFocusRing-B4X02W1m.js";import"./useHover-BSW-c3fk.js";import"./Hidden-35ClmOsw.js";import"./FieldError-CCuDrX4O.js";import"./Text-Dy6h6amc.js";import"./Autocomplete-D8VMgQFV.js";import"./keyboard-oAumqpxk.js";import"./getMetaValue-gTVstFQa.js";import"./useEvent-2-avWBCx.js";import"./useLabels-D8N7RPXj.js";import"./useLocalizedStringFormatter-DwZD-6hy.js";import"./I18nProvider-LLVvPA--.js";import"./useControlledState-J0ffX50J.js";import"./Label-BNXZUxdo.js";import"./useTextField-DOrpxycl.js";import"./useField-Cxc0kSbm.js";import"./useLabel-Bi-1mg_K.js";import"./useFormReset-Bo6PL0u5.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
