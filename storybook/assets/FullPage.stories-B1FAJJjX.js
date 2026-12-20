import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-DXvAtda5.js";import{T as y}from"./TestRouter-DhTnps0R.js";import{P as l}from"./PluginHeader-SVHfl6kD.js";import{C as p}from"./Container-ZPaEuE_T.js";import{T as t}from"./Text-BSeK4OZF.js";import{B as j}from"./BUIProvider-B6pljkMO.js";import"./preload-helper-PPVm8Dsz.js";import"./index-C3tlpsOn.js";import"./index-fjc1K7Qq.js";import"./utils-Bga1-uOR.js";import"./useObjectRef-wHoPpimG.js";import"./useCollection-Dm2LsGlS.js";import"./CollectionBuilder-D_YEq4sd.js";import"./filterDOMProps-DzeXo6cy.js";import"./openLink-Da7g8WYq.js";import"./Hidden-DhrdMs0X.js";import"./keyboard-Bciw5Obx.js";import"./getMetaValue-D1gcLit6.js";import"./FocusScope-BhtGwrkl.js";import"./useEvent--w7VAUJn.js";import"./useFocusRing-BGrHBbr3.js";import"./I18nProvider-B8bvFX8m.js";import"./usePress-BEZxqAJw.js";import"./textSelection-BZHo5VIM.js";import"./useControlledState-CIId-_T-.js";import"./Link-CiTaFcDM.js";import"./useLink-BLvgn6sc.js";import"./useHover-qlqx_1DC.js";import"./useLocalizedStringFormatter-BTHANRRJ.js";import"./Button-X6elNmXA.js";import"./Label-BSRKOKld.js";import"./useLabel-heqvPofe.js";import"./useLabels-Dzaf_Ys2.js";import"./number-DcfOZPCE.js";import"./useButton-DseO0ZLt.js";import"./Menu-SNxRoU-2.js";import"./Autocomplete-DXSYmv0j.js";import"./useLoadMoreSentinel-CoISrrwj.js";import"./Input-DG86w_fx.js";import"./ListBox-CkRf-gJO.js";import"./SelectionIndicator-ONB2NM7l.js";import"./Separator-D1TuKt7w.js";import"./Text-BPaQgQCS.js";import"./useListState-CiutZTKE.js";import"./Dialog-BDpfIjhz.js";import"./Heading-CniDFIIu.js";import"./useOverlayTriggerState-C5fuY462.js";import"./VisuallyHidden-BbC9Rn0j.js";import"./animation-sOgxvxwc.js";import"./SearchField-BMNsuH7i.js";import"./FieldError-BqqD7s_Z.js";import"./Form-CyPvIBBf.js";import"./useFormValidation-B1Fbz3di.js";import"./useTextField-CTjoA4h6.js";import"./useField-DDtHILsm.js";import"./useFormReset-TQqHPl02.js";import"./Virtualizer-DcICW1Xn.js";import"./useFilter-r3a5ybje.js";import"./getNodeText-CWCmjfMu.js";import"./BUIRoutingProvider-Ca6igbVJ.js";import"./Link-B-Un9k7k.js";import"./Tooltip-Dwfg9vJi.js";import"./useTooltipTriggerState-BaOF8nXi.js";import"./VisuallyHidden-CCmlCDpa.js";import"./Tabs-BYlZ7NfR.js";import"./useHasTabbableChild-Bj83i8DH.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
