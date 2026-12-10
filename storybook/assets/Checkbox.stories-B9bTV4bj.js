import{j as e,p as m}from"./iframe-Xqj5exDl.js";import{T as l}from"./TestRouter-BL22oMnL.js";import{C as r}from"./Checkbox-CvI93D_A.js";import{F as p}from"./Flex-C7A-zwoH.js";import{L as u}from"./Link-Bwb-HjwB.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DVwbtEVk.js";import"./BUIProvider-DKvu_SuR.js";import"./Checkbox-CoAocGU7.js";import"./utils-aMtN-DCR.js";import"./useObjectRef-Bhc-SuuZ.js";import"./FieldError-DX9Ep3Hk.js";import"./Text-CwgddkcI.js";import"./Hidden-Rzz-Q1wq.js";import"./useFocusRing-Cvkhu5_n.js";import"./Form-C9ttHEA-.js";import"./useFormValidation-HoBlKYJx.js";import"./Label-C-tcBRit.js";import"./useField-B3QpaPWr.js";import"./useLabel-sgdGvkTj.js";import"./useLabels-Cewbn2iM.js";import"./useToggle-D_tg6cUo.js";import"./useFormReset-BBTjbgLY.js";import"./usePress-ekQIpkPe.js";import"./textSelection-BqDlJln0.js";import"./getMetaValue-ymXTSrnr.js";import"./useSlot-DpH8r-YW.js";import"./useToggleState-BGg2bmdb.js";import"./useControlledState-GUtw7vz7.js";import"./useHover-Dd2UVNmq.js";import"./VisuallyHidden-CDHhHOGx.js";import"./index-Emym6ZCg.js";import"./useLink-Cm8J_UKz.js";import"./getNodeText-C04XaeC3.js";import"./BUIRoutingProvider-ZfLLOqYX.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
})`,...a.input.parameters?.docs?.source}}};const N=["Default","Selected","Indeterminate","WithLongText","Invalid","AllVariants"];export{a as AllVariants,t as Default,n as Indeterminate,o as Invalid,i as Selected,s as WithLongText,N as __namedExportsOrder};
