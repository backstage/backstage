import{j as r,p as d}from"./iframe-DXvAtda5.js";import{$ as m}from"./Form-CyPvIBBf.js";import{$ as a}from"./Input-DG86w_fx.js";import{$ as s}from"./TextField-BP6Q2lZi.js";import{F as o}from"./FieldError-CavOPDZ0.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-Bga1-uOR.js";import"./useObjectRef-wHoPpimG.js";import"./useFormValidation-B1Fbz3di.js";import"./filterDOMProps-DzeXo6cy.js";import"./openLink-Da7g8WYq.js";import"./useFocusRing-BGrHBbr3.js";import"./useHover-qlqx_1DC.js";import"./Hidden-DhrdMs0X.js";import"./FieldError-BqqD7s_Z.js";import"./Text-BPaQgQCS.js";import"./Autocomplete-DXSYmv0j.js";import"./keyboard-Bciw5Obx.js";import"./getMetaValue-D1gcLit6.js";import"./useEvent--w7VAUJn.js";import"./useLabels-Dzaf_Ys2.js";import"./useLocalizedStringFormatter-BTHANRRJ.js";import"./I18nProvider-B8bvFX8m.js";import"./useControlledState-CIId-_T-.js";import"./Label-BSRKOKld.js";import"./useTextField-CTjoA4h6.js";import"./useField-DDtHILsm.js";import"./useLabel-heqvPofe.js";import"./useFormReset-TQqHPl02.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
