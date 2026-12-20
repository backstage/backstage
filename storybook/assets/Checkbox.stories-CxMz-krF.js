import{j as e,p as m}from"./iframe-DXvAtda5.js";import{T as l}from"./TestRouter-DhTnps0R.js";import{C as r}from"./Checkbox-DCS8Czu2.js";import{F as p}from"./Flex-BJUi2BSY.js";import{L as u}from"./Link-B-Un9k7k.js";import"./preload-helper-PPVm8Dsz.js";import"./index-C3tlpsOn.js";import"./BUIProvider-B6pljkMO.js";import"./Checkbox-_q-r-kRy.js";import"./utils-Bga1-uOR.js";import"./useObjectRef-wHoPpimG.js";import"./FieldError-BqqD7s_Z.js";import"./Text-BPaQgQCS.js";import"./Hidden-DhrdMs0X.js";import"./filterDOMProps-DzeXo6cy.js";import"./openLink-Da7g8WYq.js";import"./Form-CyPvIBBf.js";import"./useFormValidation-B1Fbz3di.js";import"./useFocusRing-BGrHBbr3.js";import"./Label-BSRKOKld.js";import"./useField-DDtHILsm.js";import"./useLabel-heqvPofe.js";import"./useLabels-Dzaf_Ys2.js";import"./useToggle-C1V-qHbX.js";import"./useFormReset-TQqHPl02.js";import"./usePress-BEZxqAJw.js";import"./textSelection-BZHo5VIM.js";import"./getMetaValue-D1gcLit6.js";import"./useSlot-DiqzpAU0.js";import"./useToggleState-D2avU4nR.js";import"./useControlledState-CIId-_T-.js";import"./useHover-qlqx_1DC.js";import"./VisuallyHidden-BbC9Rn0j.js";import"./index-fjc1K7Qq.js";import"./useLink-BLvgn6sc.js";import"./getNodeText-CWCmjfMu.js";import"./BUIRoutingProvider-Ca6igbVJ.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
