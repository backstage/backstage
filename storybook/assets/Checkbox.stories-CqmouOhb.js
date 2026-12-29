import{j as e,p as m}from"./iframe-DFggDLQ0.js";import{T as l}from"./TestRouter-XghFTqcH.js";import{C as r}from"./Checkbox-CH6uaaxH.js";import{F as p}from"./Flex-oj2sYMS3.js";import{L as u}from"./Link-D4TXz7g8.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CXPztUnl.js";import"./BUIProvider-ECuJ9-5B.js";import"./Checkbox-BscX8HeF.js";import"./utils-BDeqIYzX.js";import"./useObjectRef-LOFLeKVf.js";import"./FieldError-D63-lqga.js";import"./Text-BlMVpQ4S.js";import"./Hidden-DUewrXHX.js";import"./filterDOMProps-DsciZ2qO.js";import"./openLink-Du8f0m7Z.js";import"./Form-CU6SZMDp.js";import"./useFormValidation-CmttTq9L.js";import"./useFocusRing-BC2_2NH6.js";import"./Label-D885-jyb.js";import"./useField-CjLtPWWt.js";import"./useLabel-d-scpnUk.js";import"./useLabels-C6mJ--EZ.js";import"./useToggle-DRH8fkud.js";import"./useFormReset-DdZ9-sEt.js";import"./usePress-CaH8MoJJ.js";import"./textSelection-Dpf8aiEl.js";import"./getMetaValue-Bp1S9QOC.js";import"./useSlot-BSMTTF3m.js";import"./useToggleState-CXM7GxRm.js";import"./useControlledState-MG1RLIL1.js";import"./useHover-7tp7dFT9.js";import"./VisuallyHidden-Btewrnfn.js";import"./index-B0fvM41_.js";import"./useLink-BcGdhsVZ.js";import"./getNodeText-CKvaJWg1.js";import"./BUIRoutingProvider-DjwGEfxK.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
