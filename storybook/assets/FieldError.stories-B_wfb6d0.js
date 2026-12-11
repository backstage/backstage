import{j as r,p as d}from"./iframe-D_DdQ-Pr.js";import{$ as m}from"./Form-BCQl58BK.js";import{$ as a}from"./Input-BcNLM6Rd.js";import{$ as s}from"./TextField-BC-vqA5R.js";import{F as o}from"./FieldError-LaZzVJg8.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-BMKRX00a.js";import"./useObjectRef-CNuQfHH9.js";import"./useFormValidation-DAil5Fdg.js";import"./useFocusRing-BihVy0GW.js";import"./useHover-mF-a0KQE.js";import"./Hidden-BHujS8Kb.js";import"./FieldError-6pOfN1Y4.js";import"./Text-SVa9oDG4.js";import"./Autocomplete-Sw6ZMGIg.js";import"./keyboard-D6xu7Ado.js";import"./getMetaValue-CEUpHiok.js";import"./useEvent-BUkaHlxb.js";import"./useLabels-CKbGNRe4.js";import"./useLocalizedStringFormatter-Cs6kbPNV.js";import"./I18nProvider-BHUdWG_M.js";import"./useControlledState-DOQYsutZ.js";import"./Label-KB4_Joi_.js";import"./useTextField-D5P1KR8x.js";import"./useField-CezTF2-I.js";import"./useLabel-CVrJsnoU.js";import"./useFormReset-Cqzv0uXX.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
