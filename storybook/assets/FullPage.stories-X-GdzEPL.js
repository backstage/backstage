import{aE as x,r as b,aF as f,j as e,p as P}from"./iframe-DFggDLQ0.js";import{T as y}from"./TestRouter-XghFTqcH.js";import{P as l}from"./PluginHeader-BhNj-A5c.js";import{C as p}from"./Container-BQzFNX4t.js";import{T as t}from"./Text-CoaU_vYc.js";import{B as j}from"./BUIProvider-ECuJ9-5B.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CXPztUnl.js";import"./index-B0fvM41_.js";import"./utils-BDeqIYzX.js";import"./useObjectRef-LOFLeKVf.js";import"./useCollection-C3J15MtS.js";import"./CollectionBuilder-DPlFf1zz.js";import"./filterDOMProps-DsciZ2qO.js";import"./openLink-Du8f0m7Z.js";import"./Hidden-DUewrXHX.js";import"./keyboard-Xk34DOS4.js";import"./getMetaValue-Bp1S9QOC.js";import"./FocusScope-CvemnyOo.js";import"./useEvent-CkI3C8TI.js";import"./useFocusRing-BC2_2NH6.js";import"./I18nProvider-By0Dn4kf.js";import"./usePress-CaH8MoJJ.js";import"./textSelection-Dpf8aiEl.js";import"./useControlledState-MG1RLIL1.js";import"./Link-Cv15ullZ.js";import"./useLink-BcGdhsVZ.js";import"./useHover-7tp7dFT9.js";import"./useLocalizedStringFormatter-T1mfzzll.js";import"./Button-BXPiNuur.js";import"./Label-D885-jyb.js";import"./useLabel-d-scpnUk.js";import"./useLabels-C6mJ--EZ.js";import"./number-BV21aUUQ.js";import"./useButton-g4upYRTc.js";import"./Menu-7Y1bCmBB.js";import"./Autocomplete-D3AVBBZj.js";import"./useLoadMoreSentinel-C7EFBHEm.js";import"./Input-C7SURyV7.js";import"./ListBox-s_F2R570.js";import"./SelectionIndicator-CDs0lR-2.js";import"./Separator-DP5cIbnJ.js";import"./Text-BlMVpQ4S.js";import"./useListState-Bfjd4C-w.js";import"./Dialog-BT9l32yQ.js";import"./Heading-D698aCto.js";import"./useOverlayTriggerState-Bb-uIT7W.js";import"./VisuallyHidden-Btewrnfn.js";import"./animation-C6nsvywv.js";import"./SearchField-BkubHmLb.js";import"./FieldError-D63-lqga.js";import"./Form-CU6SZMDp.js";import"./useFormValidation-CmttTq9L.js";import"./useTextField-DjysM43F.js";import"./useField-CjLtPWWt.js";import"./useFormReset-DdZ9-sEt.js";import"./Virtualizer-CvFJQ_z8.js";import"./useFilter-DwHMWpEo.js";import"./getNodeText-CKvaJWg1.js";import"./BUIRoutingProvider-DjwGEfxK.js";import"./Link-D4TXz7g8.js";import"./Tooltip-gmR7BML3.js";import"./useTooltipTriggerState-DyqGvvyl.js";import"./VisuallyHidden-CtAYoB8D.js";import"./Tabs-TPU6v5Um.js";import"./useHasTabbableChild-lUaqZjvS.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
