import{j as r,p as d}from"./iframe-CpWFrTv6.js";import{$ as m}from"./Form-CuQGOrPT.js";import{$ as a}from"./Input-96XzWB02.js";import{$ as s}from"./TextField-DGRzDVqK.js";import{F as o}from"./FieldError-64ZaBlh7.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-CDT9tY2S.js";import"./useObjectRef-Dh2gEfa6.js";import"./useFormValidation-Cur0ZOXd.js";import"./filterDOMProps-B_LRQ0gi.js";import"./openLink-CRSUmF9H.js";import"./useFocusRing-pSbT8Kry.js";import"./useHover-7UHS_zKF.js";import"./Hidden-Dcs5W3HO.js";import"./FieldError-B-jWK6Sw.js";import"./Text-DQ6obkK9.js";import"./Autocomplete-DZ0WCin3.js";import"./keyboard-CtHdo0qK.js";import"./getMetaValue-B5v1OLn3.js";import"./useEvent-DA1vBrh4.js";import"./useLabels-B3ziwJR7.js";import"./useLocalizedStringFormatter-jc5sF4Zn.js";import"./I18nProvider-CRirKOMA.js";import"./useControlledState-CaNP8dJw.js";import"./Label-Bvv7VhQS.js";import"./useTextField-h0Ke41sc.js";import"./useField-C9OU5ioH.js";import"./useLabel-D_sXTCHO.js";import"./useFormReset-kVeTx1gV.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
