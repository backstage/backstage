import{j as r,p as d}from"./iframe-wOQ48tvl.js";import{$ as m}from"./Form-CjaEv97T.js";import{$ as a}from"./Input-CczGhODW.js";import{$ as s}from"./TextField-DiSwxVJB.js";import{F as o}from"./FieldError-DOO_RjqY.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-BMN5EPJK.js";import"./useObjectRef-CBLoYG0b.js";import"./useFormValidation-CSExzoqA.js";import"./filterDOMProps-4WW7YgQ9.js";import"./openLink-BAlh8m2g.js";import"./useFocusRing-ChoIdzON.js";import"./useHover-BAVrh_8W.js";import"./Hidden-vcBl7Guh.js";import"./FieldError-BR69Jx0s.js";import"./Text-Cmwu8jx5.js";import"./Autocomplete-3UtPbs2L.js";import"./keyboard-5a99rQ90.js";import"./getMetaValue-BIdg-ha7.js";import"./useEvent-C1nFOXZL.js";import"./useLabels-CqLv0P9p.js";import"./useLocalizedStringFormatter-B-Mg3XxB.js";import"./I18nProvider-BWhHJcWj.js";import"./useControlledState-BrL7wu9M.js";import"./Label-B5X2HxGe.js";import"./useTextField-DNu5Y2Vq.js";import"./useField-BrZDWD5o.js";import"./useLabel-DT77pOmr.js";import"./useFormReset-FGAApq89.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
