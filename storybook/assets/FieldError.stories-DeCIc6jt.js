import{j as r,p as d}from"./iframe-CHr1Mr1f.js";import{$ as m}from"./Form-DXQVxY_N.js";import{$ as a}from"./Input-BlxJUvmP.js";import{$ as s}from"./TextField-CNCutRht.js";import{F as o}from"./FieldError---9WD0r6.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-BQYiFMzT.js";import"./useObjectRef-Bwaql2A-.js";import"./useFormValidation-BTEFhE1X.js";import"./filterDOMProps-DBDzakSp.js";import"./openLink-CVvHQPVr.js";import"./useFocusRing-BEkBZy44.js";import"./useHover-CXN9QW42.js";import"./Hidden-FmCdvfs2.js";import"./FieldError-t0TmtS0K.js";import"./Text-BkIwty03.js";import"./Autocomplete-Cjwd0E5w.js";import"./keyboard-BIkDG9LV.js";import"./getMetaValue-BHwnTTcn.js";import"./useEvent-bd-Lj6r4.js";import"./useLabels-B69CyS5u.js";import"./useLocalizedStringFormatter-D9S1BhvI.js";import"./I18nProvider-SNg35ZO9.js";import"./useControlledState-Bsrldiy7.js";import"./Label-CsfiQ6Mu.js";import"./useTextField-DW3Rc6Bj.js";import"./useField-CFsNGivn.js";import"./useLabel-DT-iQ2A7.js";import"./useFormReset-zzFoRd2l.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
