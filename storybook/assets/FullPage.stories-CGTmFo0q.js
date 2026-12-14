import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-CTv_ThWl.js";import{T as y}from"./TestRouter-BblyusPE.js";import{P as l}from"./PluginHeader-DPdnwT7g.js";import{C as p}from"./Container-BB_YYfsp.js";import{T as t}from"./Text-BiIpbA49.js";import{B as j}from"./BUIProvider-DhPMx5Vu.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DeQzmwkl.js";import"./index-B4BWNHky.js";import"./utils-DFtPqwza.js";import"./useObjectRef-BqhUOl2T.js";import"./useCollection-HNtjIssE.js";import"./useFocusRing-x6gNxpEG.js";import"./Hidden-BbcvXWe8.js";import"./keyboard-yaq_Wh2_.js";import"./getMetaValue-BQS3TXIf.js";import"./FocusScope-BVJXfHjY.js";import"./useEvent-CqFob8BR.js";import"./I18nProvider-DHc0m-Xj.js";import"./usePress-KH4SPP2C.js";import"./textSelection-C-XN40PG.js";import"./useControlledState-CkN4iPZj.js";import"./Link-DxFs4qW7.js";import"./useLink-DCQ6Nw49.js";import"./useHover-CIyqVL-0.js";import"./useLocalizedStringFormatter-DsPw48O8.js";import"./Button-CIkDFgRD.js";import"./Label-S_keZ4tA.js";import"./useLabel-CB8v1dV4.js";import"./useLabels-BF7nFqCN.js";import"./number-KVwPX_L5.js";import"./useButton-D5FbBPqB.js";import"./Menu-DMZDKYRb.js";import"./Autocomplete-CFLhzt1p.js";import"./useLoadMoreSentinel-D-pQyyze.js";import"./Input-CG2VcQt1.js";import"./ListBox-0SmjGHaT.js";import"./SelectionIndicator-CnK7C02F.js";import"./Text-CkTk1pxt.js";import"./useListState-s8VKVtYs.js";import"./Dialog-Cm0or2Np.js";import"./Heading-CwVn40VH.js";import"./useOverlayTriggerState-DVLGRdsO.js";import"./VisuallyHidden-DgU1nmVc.js";import"./animation-Cdojz8Xp.js";import"./SearchField-A9TUKAau.js";import"./FieldError-B_rm_wNt.js";import"./Form-PhZJMBPW.js";import"./useFormValidation-CBh_IGxZ.js";import"./useTextField-CooF2WiG.js";import"./useField-D2arO3pR.js";import"./useFormReset-Hp1rPbJD.js";import"./Virtualizer-C7z2RHWR.js";import"./useFilter-ChKLNyVy.js";import"./getNodeText-CC7MmdSM.js";import"./BUIRoutingProvider-CVYfFteN.js";import"./Link-BrgG6jVu.js";import"./Tooltip-8fuxmkcI.js";import"./useTooltipTriggerState-CBG7DxfX.js";import"./VisuallyHidden-CNDQz7TP.js";import"./Tabs-BrA6F59a.js";import"./useHasTabbableChild-J_6mXw0Y.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
})`,...s.input.parameters?.docs?.source}}};const De=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,De as __namedExportsOrder};
