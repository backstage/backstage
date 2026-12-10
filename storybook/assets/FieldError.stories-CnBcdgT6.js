import{j as r,p as d}from"./iframe-DTfmXPpm.js";import{$ as m}from"./Form-OUPfwMlQ.js";import{$ as a}from"./Input-DSrUDDaH.js";import{$ as s}from"./TextField-BQM_jc4d.js";import{F as o}from"./FieldError-CU_94JzL.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-ffgtD381.js";import"./useObjectRef-C4luBamB.js";import"./useFormValidation-CCZF8gOD.js";import"./useFocusRing-BqxCzbta.js";import"./useHover-CmNWdnhZ.js";import"./Hidden-DV_HhHJ5.js";import"./FieldError-BVwKaYTY.js";import"./Text-BfxkMrz6.js";import"./Autocomplete-K7aJgTEL.js";import"./keyboard-Cq6o3mmx.js";import"./getMetaValue-D50k4V05.js";import"./useEvent-DmscAqdU.js";import"./useLabels-CLbCeLtg.js";import"./useLocalizedStringFormatter-BjxeraMD.js";import"./I18nProvider-Dpo33l_S.js";import"./useControlledState-CiVZQlR1.js";import"./Label-CF2RclEx.js";import"./useTextField-viY6r-i2.js";import"./useField-Bb0u3_la.js";import"./useLabel-blSSjmpE.js";import"./useFormReset-CJA97n-2.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
