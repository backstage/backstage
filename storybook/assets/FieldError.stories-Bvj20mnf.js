import{j as r,p as d}from"./iframe-DTXOtOZy.js";import{$ as m}from"./Form-DksU7y3D.js";import{$ as a}from"./Input-Dhbzs7Hj.js";import{$ as s}from"./TextField-IDd9Xq37.js";import{F as o}from"./FieldError-C9qN9bF7.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-MkFKO6if.js";import"./useObjectRef-CIEsT_q6.js";import"./useFormValidation-SZybrpdd.js";import"./filterDOMProps-BPZYYRmM.js";import"./openLink-6FD6YHd-.js";import"./useFocusRing-BvzMcejy.js";import"./useHover-DGe9Vy1b.js";import"./Hidden-BSbNdDku.js";import"./FieldError-BmOCB3Ow.js";import"./Text-DYQVXMLT.js";import"./Autocomplete-4xgGQIkQ.js";import"./keyboard-Ca4nYyx2.js";import"./getMetaValue-CU0VvuAr.js";import"./useEvent-BJ-iJDIa.js";import"./useLabels-pfzjUnho.js";import"./useLocalizedStringFormatter-VYvHEzj5.js";import"./I18nProvider-BZwNWYaz.js";import"./useControlledState-GURAuWfY.js";import"./Label-CuVlE5rk.js";import"./useTextField-3fd0xrd1.js";import"./useField-D6oe9XJt.js";import"./useLabel-CXhVEpe2.js";import"./useFormReset--LmhP8AR.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
