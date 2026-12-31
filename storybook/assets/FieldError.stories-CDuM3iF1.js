import{j as r,p as d}from"./iframe-CwWUWm1g.js";import{$ as m}from"./Form-B8guApj9.js";import{$ as a}from"./Input-CP_I9nIa.js";import{$ as s}from"./TextField-7j-NabGA.js";import{F as o}from"./FieldError-B02escLR.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-D7nbKrI_.js";import"./useObjectRef-C68pJqtT.js";import"./useFormValidation-BC_osfdk.js";import"./filterDOMProps-1jJ--V1S.js";import"./openLink-Cbxvl05r.js";import"./useFocusRing-G-yx658D.js";import"./useHover-Dh4ML6J6.js";import"./Hidden-BUGSwUl5.js";import"./FieldError-CpWpVS-h.js";import"./Text-DQ-42SdM.js";import"./Autocomplete-CCMKYD0u.js";import"./keyboard-BeX70i0V.js";import"./getMetaValue-C3VdDk0h.js";import"./useEvent-C0a_1MvS.js";import"./useLabels-BoECRFNF.js";import"./useLocalizedStringFormatter-DuIk5TAx.js";import"./I18nProvider-TPxM0BmI.js";import"./useControlledState-DAmgUGCS.js";import"./Label-DthpEucm.js";import"./useTextField-DjnXxrU0.js";import"./useField-2z1nt46U.js";import"./useLabel-T72Tfjzj.js";import"./useFormReset-Clfh7wlV.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
