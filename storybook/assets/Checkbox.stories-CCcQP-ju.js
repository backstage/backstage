import{j as e,p as m}from"./iframe-DkKyqtnf.js";import{T as l}from"./TestRouter-B6bLSsXV.js";import{C as r}from"./Checkbox-DMuCkL3s.js";import{F as p}from"./Flex-DKOpx5VW.js";import{L as u}from"./Link-Dv81D1zR.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CgL8GESq.js";import"./BUIProvider-vQfAM_51.js";import"./Checkbox-CoP44VAe.js";import"./utils-DAGpLBEk.js";import"./useObjectRef-D8wa8JNz.js";import"./FieldError-DoGHD4hW.js";import"./Text-BRu7yDr7.js";import"./Hidden-DqQ5SiCo.js";import"./filterDOMProps-DcWVPh56.js";import"./openLink-DpG4Olxn.js";import"./Form-ClJG4eHa.js";import"./useFormValidation-BdSyZ4Ng.js";import"./useFocusRing-vAAO4-NG.js";import"./Label-CrQC5z4q.js";import"./useField-aeYUTy41.js";import"./useLabel-DzPhVi9R.js";import"./useLabels-C8sp1NFZ.js";import"./useToggle-CL-zW-LV.js";import"./useFormReset-DIyIuVsk.js";import"./usePress-8ZS98_rM.js";import"./textSelection-DTeEebRz.js";import"./getMetaValue-BR4Hvyy1.js";import"./useSlot-C146R8Qk.js";import"./useToggleState-CQrGSQXX.js";import"./useControlledState-D6vuqDcP.js";import"./useHover-D7f4NjlW.js";import"./VisuallyHidden-Bema0iRi.js";import"./index-cilE16dX.js";import"./useLink-CuL8I1ir.js";import"./getNodeText-Ck0074gl.js";import"./BUIRoutingProvider-C9bK8_sR.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
