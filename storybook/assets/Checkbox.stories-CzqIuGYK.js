import{j as e,p as m}from"./iframe-Czp0IO4u.js";import{T as l}from"./TestRouter-BrHAoYan.js";import{C as r}from"./Checkbox-CAvvjOpK.js";import{F as p}from"./Flex-BlbpKfnO.js";import{L as u}from"./Link-DB5Ux6Vm.js";import"./preload-helper-PPVm8Dsz.js";import"./index-7g8LZ60G.js";import"./BUIProvider-CdJWhd0s.js";import"./Checkbox-WB419K9r.js";import"./utils-CbZ_h1rv.js";import"./useObjectRef-DXxi5bBR.js";import"./FieldError-BcxZEjRU.js";import"./Text-DXyEhtcs.js";import"./Hidden-CnT28KOj.js";import"./filterDOMProps-ZnuvTNwl.js";import"./openLink-Tes_WLqJ.js";import"./Form-BfB1zb3N.js";import"./useFormValidation-BYyOAb3y.js";import"./useFocusRing-DA2zG5Jq.js";import"./Label-DLAdbHi7.js";import"./useField-BXqBnHc2.js";import"./useLabel-DWgpaGaQ.js";import"./useLabels-CpRbVLON.js";import"./useToggle-CbE5eSMZ.js";import"./useFormReset-Dww6ZB3l.js";import"./usePress-5VLyKv4W.js";import"./textSelection-R1gNQ9Xd.js";import"./getMetaValue-Dt6yCD7g.js";import"./useSlot-D1fJOwkd.js";import"./useToggleState-bIjWPQyJ.js";import"./useControlledState-BSU4l54r.js";import"./useHover-C_LVEcsq.js";import"./VisuallyHidden-DgIfpA7g.js";import"./index-B4ewpTJW.js";import"./useLink-COccMOIb.js";import"./getNodeText-BMtGbvhX.js";import"./BUIRoutingProvider-BxNU4iAM.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
