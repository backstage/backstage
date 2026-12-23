import{j as e,p as m}from"./iframe-qNBXTBGT.js";import{T as l}from"./TestRouter-C0ZVr6Pv.js";import{C as r}from"./Checkbox-BtvMaeia.js";import{F as p}from"./Flex-C69SlMVL.js";import{L as u}from"./Link-HLkZOyq1.js";import"./preload-helper-PPVm8Dsz.js";import"./index-C7xKpQf5.js";import"./BUIProvider-B5eYhaW5.js";import"./Checkbox-CxSc1Pvv.js";import"./utils-AVybiMw9.js";import"./useObjectRef-BNmeZnT9.js";import"./FieldError-BdhJ7-Iz.js";import"./Text-BFfpmGLN.js";import"./Hidden-BKAu-Ii0.js";import"./filterDOMProps-BShFhimH.js";import"./openLink-BtHwOCBM.js";import"./Form-hlfeQKe8.js";import"./useFormValidation-DNu7DYar.js";import"./useFocusRing-ltuK6PlH.js";import"./Label-hx9_i2tY.js";import"./useField-CU9kimLy.js";import"./useLabel-DOqNDUlS.js";import"./useLabels-BcSFV1vO.js";import"./useToggle-CnUvYX_I.js";import"./useFormReset-DioD36uQ.js";import"./usePress-CyxBreKO.js";import"./textSelection-B_K-A-YS.js";import"./getMetaValue-B-KgIa3m.js";import"./useSlot-iWCyaf_C.js";import"./useToggleState-B3bqWkXm.js";import"./useControlledState-BQBnTp-X.js";import"./useHover-BBsnYm7C.js";import"./VisuallyHidden-ClseF82S.js";import"./index-DE4PBhqx.js";import"./useLink-BbrdbO64.js";import"./getNodeText-DEXLBIU-.js";import"./BUIRoutingProvider-tjHFZhsL.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Accept terms and conditions'
  }
})`,...t.input.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    isSelected: true
  }
})`,...i.parameters?.docs?.source}}};n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Select all',
    isIndeterminate: true
  }
})`,...n.input.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    children: <>
        I agree to receive future communication from Spotify. You may
        unsubscribe from these communications at any time. Please review our{' '}
        <Link href="#">Privacy Policy</Link>
      </>
  },
  decorators: [Story => <TestRouter>
        <Story />
      </TestRouter>]
})`,...s.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    isInvalid: true
  }
})`,...o.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  ...Default.input,
  render: () => <Flex direction="column" gap="2">
      <Checkbox>Unchecked</Checkbox>
      <Checkbox isSelected>Checked</Checkbox>
      <Checkbox isIndeterminate>Indeterminate</Checkbox>
      <Checkbox isDisabled>Disabled</Checkbox>
      <Checkbox isSelected isDisabled>
        Checked & Disabled
      </Checkbox>
      <Checkbox isIndeterminate isDisabled>
        Indeterminate & Disabled
      </Checkbox>
      <Checkbox isInvalid>Invalid</Checkbox>
      <Checkbox isInvalid isSelected>
        Invalid & Checked
      </Checkbox>
      <Checkbox isInvalid isIndeterminate>
        Invalid & Indeterminate
      </Checkbox>
    </Flex>
})`,...a.input.parameters?.docs?.source}}};const X=["Default","Selected","Indeterminate","WithLongText","Invalid","AllVariants"];export{a as AllVariants,t as Default,n as Indeterminate,o as Invalid,i as Selected,s as WithLongText,X as __namedExportsOrder};
