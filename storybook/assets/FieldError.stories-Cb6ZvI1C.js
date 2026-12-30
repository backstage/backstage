import{j as r,p as d}from"./iframe-BlsQALJt.js";import{$ as m}from"./Form-DIvNlJR3.js";import{$ as a}from"./Input-DmE2BHqw.js";import{$ as s}from"./TextField-C3nW4I_b.js";import{F as o}from"./FieldError-CV2TDJMG.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-DhCTgjKc.js";import"./useObjectRef-C-PaOWek.js";import"./useFormValidation-C2FkspeQ.js";import"./filterDOMProps-DJ9FDx8P.js";import"./openLink-DVq0sGc2.js";import"./useFocusRing-CXx5C-tO.js";import"./useHover-DnsSLGHH.js";import"./Hidden-DXJcQnBi.js";import"./FieldError-DmSBqSQr.js";import"./Text-Dh23as0z.js";import"./Autocomplete-DhTZqsYR.js";import"./keyboard-BY3ZhELh.js";import"./getMetaValue-BDK8c999.js";import"./useEvent-BACrYZtd.js";import"./useLabels-C6hfL6xH.js";import"./useLocalizedStringFormatter-0KikILfZ.js";import"./I18nProvider-DaLYAJ2W.js";import"./useControlledState-BsBbttZv.js";import"./Label-CJg8VzeF.js";import"./useTextField-BxelNxHn.js";import"./useField-SroiQ33-.js";import"./useLabel-ByC4Ex2X.js";import"./useFormReset-MRDvmw-j.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
