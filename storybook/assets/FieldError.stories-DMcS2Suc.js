import{j as r,p as d}from"./iframe-BlM7CLkO.js";import{$ as m}from"./Form-k30rLOcx.js";import{$ as a}from"./Input-LWM77R3i.js";import{$ as s}from"./TextField-BntWTt61.js";import{F as o}from"./FieldError-CGYdQyxC.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-DHEiC6Yn.js";import"./useObjectRef-BMvc92QP.js";import"./useFormValidation-CrFGdp23.js";import"./filterDOMProps-B-YFMZb8.js";import"./openLink-Dq5Cq5iB.js";import"./useFocusRing-CNlkCidc.js";import"./useHover-BwqHJ5XO.js";import"./Hidden-CU2OIGYY.js";import"./FieldError-BDLbjLQk.js";import"./Text-DSlNOT5Z.js";import"./Autocomplete-miYb87o1.js";import"./keyboard-D8hFKcOU.js";import"./getMetaValue-DlCq8zHr.js";import"./useEvent-DEZfI2fd.js";import"./useLabels-D0JVfXcn.js";import"./useLocalizedStringFormatter-DAhqx-ib.js";import"./I18nProvider-iNZ8Pw_I.js";import"./useControlledState-jPc9rnMy.js";import"./Label-D7q7qmGT.js";import"./useTextField-B_pcdsTg.js";import"./useField-56w8EkjX.js";import"./useLabel-B__aqb2k.js";import"./useFormReset-BYbtmJ2F.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
